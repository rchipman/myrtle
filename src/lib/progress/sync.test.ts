/**
 * Progress is safe to sync (sync-ready-progress, docs/plans/sync-design.md):
 * two devices' copies merge with nothing lost, whatever their time zones and
 * clocks; a Start over stays done; an older build keeps what it doesn't
 * understand; and an export from the release before ids imports whole.
 *
 * Each device is its own localStorage, run through the real store, with the
 * time zone set per device.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  EMPTY_PROGRESS,
  PROGRESS_KEY,
  PROGRESS_V1_KEY,
  combinedWith,
  mergeProgress,
  normalize,
  parseImportFile,
  parseStored,
  serialize,
  type ProgressState,
} from "./model";
import {
  CORRUPT_BACKUP_KEY,
  _resetStoreForTests,
  addUseTime,
  changePlan,
  combineProgress,
  exportProgress,
  getProgress,
  markChapter,
  progressIsSaved,
  recordIdeaRead,
  recordQuizAnswer,
  replaceProgress,
  saveMark,
  saveReflection,
  startOver,
  startPlan,
  syncProgress,
} from "./store";
import { pastPlans, runningPlan, resumePlan } from "./plans";

const V1_EXPORT = readFileSync(
  join(__dirname, "fixtures", "v1-export.json"),
  "utf8",
);
const V1 = JSON.parse(V1_EXPORT).progress;
const LISTS = [
  "reads",
  "answers",
  "milestones",
  "reflections",
  "chapters",
  "marks",
  "takes",
  "echoes",
  "uses",
] as const;

type Device = { data: Map<string, string>; tz: string };
let current: Device | null = null;
const originalTz = process.env.TZ;

function device(tz: string): Device {
  return { data: new Map(), tz };
}

/** Runs `fn` as if on `d`: its storage, its time zone, a fresh page view. */
function on<T>(d: Device, fn: () => T): T {
  current = d;
  process.env.TZ = d.tz;
  _resetStoreForTests();
  try {
    return fn();
  } finally {
    process.env.TZ = originalTz;
  }
}

/** What a sync would do: each device takes in the other's copy. */
function sync(a: Device, b: Device) {
  const pa = on(a, getProgress);
  const pb = on(b, getProgress);
  on(a, () => syncProgress(pb));
  on(b, () => syncProgress(pa));
}

beforeEach(() => {
  const g = globalThis as Record<string, unknown>;
  g.localStorage = {
    getItem: (k: string) => current?.data.get(k) ?? null,
    setItem: (k: string, v: string) => void current?.data.set(k, v),
    removeItem: (k: string) => void current?.data.delete(k),
  };
  g.window = {
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  g.Event = class {
    constructor(public type: string) {}
  };
});
afterEach(() => {
  const g = globalThis as Record<string, unknown>;
  delete g.localStorage;
  delete g.window;
  current = null;
  _resetStoreForTests();
});

const HOUR = 3_600_000;
const DAY = "2026-12-20";
const T = Date.UTC(2026, 11, 20, 23); // 3pm in California, 8am next day in Tokyo

describe("two devices", () => {
  it("in two time zones lose nothing, and agree", () => {
    const phone = device("America/Los_Angeles");
    const laptop = device("Asia/Tokyo");
    // The same idea read at the same moment: two local days, two records.
    on(phone, () => recordIdeaRead("loyal", "ruth", T));
    on(laptop, () => recordIdeaRead("loyal", "ruth", T));
    on(phone, () => saveReflection("book-ruth", "From the phone.", T + 1000));
    on(laptop, () => saveReflection("book-ruth", "From the laptop.", T + 1000));
    on(phone, () => addUseTime("listen", 1800, T));
    on(laptop, () => addUseTime("listen", 1800, T));
    sync(phone, laptop);
    const p = on(phone, getProgress);
    const l = on(laptop, getProgress);
    expect(serialize(p)).toBe(serialize(l));
    expect(p.reads.map((r) => r.day).sort()).toEqual([
      "2026-12-20",
      "2026-12-21",
    ]);
    // Two notes, one from each device: neither replaces the other.
    expect(p.reflections.map((r) => r.text).sort()).toEqual([
      "From the laptop.",
      "From the phone.",
    ]);
    // Each device's listening counts.
    expect(p.uses.reduce((n, u) => n + ("secs" in u ? u.secs : 0), 0)).toBe(
      3600,
    );
  });

  it("go by what each device had seen, not by their clocks", () => {
    const right = device("Europe/London");
    const slow = device("Europe/London"); // its clock is two days behind
    on(right, () => markChapter("ruth", 1, true, T));
    on(right, () =>
      saveMark(
        { id: "mark01mark", book: "ruth", chapter: 1, from: 1, to: 2 },
        T,
      ),
    );
    sync(right, slow);
    // Having seen both, the slow device unmarks the chapter and recolours
    // the mark, dated two days before them.
    on(slow, () => markChapter("ruth", 1, false, T - 48 * HOUR));
    on(slow, () =>
      saveMark(
        {
          id: "mark01mark",
          book: "ruth",
          chapter: 1,
          from: 1,
          to: 2,
          tone: "rose",
        },
        T - 48 * HOUR,
      ),
    );
    sync(right, slow);
    for (const d of [right, slow]) {
      const s = on(d, getProgress);
      expect(s.chapters.find((c) => c.chapter === 1)?.read).toBe(false);
      expect(s.marks[0].tone).toBe("rose");
    }
  });

  it("keep a Start over done, and keep what's made after it", () => {
    const a = device("Europe/London");
    const b = device("America/New_York");
    on(a, () => recordIdeaRead("loyal", "ruth", T));
    on(a, () =>
      recordQuizAnswer({
        quiz: "ruth-loyal",
        q: "q1",
        choice: 1,
        correct: true,
        at: T,
      }),
    );
    sync(a, b);
    expect(on(b, getProgress).reads).toHaveLength(1);
    on(a, () => startOver(T + HOUR));
    on(a, () => recordIdeaRead("glean", "ruth", T + 2 * HOUR));
    // b still holds the old progress; a union would bring it back.
    sync(a, b);
    sync(b, a);
    for (const d of [a, b]) {
      const s = on(d, getProgress);
      expect(s.reads.map((r) => r.idea)).toEqual(["glean"]);
      expect(s.answers).toEqual([]);
      expect(s.reset?.gen).toBe(1);
    }
    // Work on b after it heard of the Start over is kept.
    on(b, () => recordIdeaRead("redeemer", "ruth", T + 3 * HOUR));
    sync(a, b);
    expect(on(a, getProgress).reads.map((r) => r.idea)).toEqual([
      "glean",
      "redeemer",
    ]);
  });

  it("keep what an older build left in the version 1 key, once", () => {
    const d = device("Europe/London");
    d.data.set(PROGRESS_V1_KEY, JSON.stringify(V1));
    const first = on(d, getProgress);
    for (const k of LISTS)
      expect(first[k], k).toHaveLength(normalize(first)[k].length);
    expect(first.reads).toHaveLength(V1.reads.length);
    on(d, () => recordIdeaRead("redeemer", "ruth", T));
    // The v1 key is left for a tab still open on the old build.
    expect(d.data.get(PROGRESS_V1_KEY)).toBe(JSON.stringify(V1));
    const again = on(d, getProgress);
    expect(again.reads).toHaveLength(V1.reads.length + 1);
    for (const k of LISTS) expect(again[k].length).toBeGreaterThan(0);
    // After a Start over the old key can't bring anything back.
    on(d, () => startOver(T + HOUR));
    expect(on(d, getProgress).reads).toEqual([]);
  });

  it("keep what a newer build wrote that this one doesn't know", () => {
    const newer = {
      ...JSON.parse(serialize(normalize({ ...EMPTY_PROGRESS }))),
      reads: [
        {
          id: "newread0001",
          seq: 4,
          idea: "loyal",
          book: "ruth",
          at: T,
          day: "2026-12-20",
          mood: "glad",
        },
      ],
      prayers: [{ id: "pray000001", text: "For the road." }],
      settings: { translation: "KJV" },
      clock: 4,
    };
    const d = device("Europe/London");
    d.data.set(PROGRESS_KEY, JSON.stringify(newer));
    on(d, () => recordIdeaRead("glean", "ruth", T + HOUR));
    const stored = JSON.parse(d.data.get(PROGRESS_KEY)!);
    expect(stored.reads[0].mood).toBe("glad");
    expect(stored.prayers).toEqual(newer.prayers);
    expect(stored.settings).toEqual({ translation: "KJV" });
    expect(stored.reads[1].seq).toBe(5);
    // And through a merge with another device.
    const other = device("Asia/Tokyo");
    on(other, () => recordIdeaRead("redeemer", "ruth", T));
    sync(d, other);
    const there = JSON.parse(other.data.get(PROGRESS_KEY)!);
    expect(there.prayers).toEqual(newer.prayers);
    expect(
      there.reads.find((r: { idea: string }) => r.idea === "loyal").mood,
    ).toBe("glad");
  });

  it("never write over a newer version's value", () => {
    const d = device("Europe/London");
    const v3 = JSON.stringify({ ...V1, v: 3, kept: "for the newer build" });
    d.data.set(PROGRESS_KEY, v3);
    const s = on(d, () => {
      recordIdeaRead("redeemer", "ruth", T);
      return { saved: progressIsSaved(), p: getProgress() };
    });
    expect(d.data.get(PROGRESS_KEY)).toBe(v3);
    expect(s.saved).toBe(false);
    // The page still works from what it can read, for this page view.
    expect(s.p.reads.map((r) => r.idea)).toContain("redeemer");
  });

  it("keep a copy before a write drops a record it can't read", () => {
    const d = device("Europe/London");
    const raw = JSON.stringify({
      ...V1,
      v: 2,
      answers: [
        ...V1.answers,
        {
          quiz: "x",
          q: "q1",
          choice: 99,
          correct: true,
          at: T,
          day: "2026-12-20",
        },
      ],
    });
    d.data.set(PROGRESS_KEY, raw);
    on(d, () => recordIdeaRead("redeemer", "ruth", T));
    expect(d.data.get(CORRUPT_BACKUP_KEY)).toBe(raw);
  });
});

describe("reading plans", () => {
  const NT = {
    what: ["testament:nt"],
    start: "2026-12-20",
    end: "2027-01-18",
    minutes: 30,
  };
  const RUTH = { what: ["book:ruth"], start: "2026-12-21", end: "2026-12-24" };
  const running = (d: Device) => on(d, () => runningPlan(getProgress()));

  it("agree on two devices, the one started last running", () => {
    const a = device("Europe/London");
    const b = device("Asia/Tokyo");
    const first = on(a, () => startPlan(NT, T));
    sync(a, b);
    expect(running(b)).toMatchObject({ id: first, ...NT });
    const second = on(b, () => startPlan(RUTH, T + HOUR));
    // a hasn't heard of it, and changes the first plan more than once
    on(a, () => changePlan(first!, { end: "2027-01-31" }, T + 2 * HOUR));
    on(a, () => changePlan(first!, { from: "2026-12-22" }, T + 3 * HOUR));
    sync(a, b);
    for (const d of [a, b]) {
      expect(running(d)?.id).toBe(second);
      expect(on(d, () => pastPlans(getProgress()))).toMatchObject([
        { id: first, end: "2027-01-31", from: "2026-12-22", minutes: 30 },
      ]);
    }
    expect(serialize(on(a, getProgress))).toBe(serialize(on(b, getProgress)));
  });

  it("pause on one device and carry on from the other", () => {
    const a = device("Europe/London");
    const b = device("Asia/Tokyo");
    const id = on(a, () => startPlan(NT, T))!;
    sync(a, b);
    on(a, () => changePlan(id, { paused: "2026-12-22" }, T + HOUR));
    sync(a, b);
    expect(running(b)).toMatchObject({ id, paused: "2026-12-22" });
    const parts = Array.from({ length: 28 }, (_, i) => ({
      key: `chapter:matthew:${i + 1}`,
      kind: "chapter" as const,
      book: "matthew",
      chapter: i + 1,
      minutes: 4,
    }));
    const change = resumePlan(running(b)!, parts, new Map(), "2026-12-26");
    expect(on(b, () => changePlan(id, change, T + 2 * HOUR))).toBe(true);
    sync(a, b);
    for (const d of [a, b]) {
      expect(running(d)).toMatchObject({
        from: "2026-12-26",
        end: "2027-01-22",
        rested: 4,
      });
      expect(running(d)).not.toHaveProperty("paused");
    }
    on(a, () => changePlan(id, { closed: "ended" }, T + 3 * HOUR));
    sync(a, b);
    expect(running(b)).toBeNull();
  });

  it("take a field off, and refuse a change that makes no plan", () => {
    const d = device("Europe/London");
    const id = on(d, () => startPlan({ ...RUTH, shape: "lent" }, T))!;
    on(d, () => changePlan(id, { shape: undefined }, T + 1));
    expect(running(d)).not.toHaveProperty("shape");
    const before = running(d);
    expect(on(d, () => changePlan(id, { end: "2026-12-01" }))).toBe(false);
    expect(on(d, () => changePlan("nosuchplan", {}))).toBe(false);
    expect(on(d, () => startPlan({ ...RUTH, end: "2020-01-01" }))).toBeNull();
    expect(running(d)).toEqual(before);
  });

  it("export and import, and go with a Start over for good", () => {
    const a = device("Europe/London");
    const b = device("Asia/Tokyo");
    on(a, () => startPlan(NT, T));
    sync(a, b);
    const file = parseImportFile(
      on(a, () => exportProgress(T)),
      T,
    );
    if (!file.ok) throw new Error(file.error);
    expect(file.state.plans).toEqual(on(a, getProgress).plans);
    on(a, () => startOver(T + HOUR));
    sync(a, b);
    for (const d of [a, b]) expect(on(d, getProgress).plans).toEqual([]);
    on(a, () => combineProgress(file.state));
    expect(running(a)).toMatchObject(NT);
  });
});

describe("merge", () => {
  const states = (): ProgressState[] => {
    const a = device("Europe/London");
    const b = device("Asia/Tokyo");
    const c = device("America/Los_Angeles");
    on(a, () => recordIdeaRead("loyal", "ruth", T));
    on(a, () => markChapter("ruth", 1, true, T));
    on(b, () => markChapter("ruth", 1, false, T - HOUR));
    on(b, () => saveReflection("book-ruth", "B", T));
    on(a, () => startPlan({ what: ["ideas"], start: DAY, end: DAY }, T));
    on(b, () => startPlan({ what: ["bible"], start: DAY, end: DAY }, T));
    on(c, () => addUseTime("watch", 60, T));
    on(c, () => startOver(T));
    on(c, () => recordIdeaRead("glean", "ruth", T + 1));
    return [a, b, c].map((d) => on(d, getProgress));
  };

  it("is commutative, associative and idempotent", () => {
    const [a, b, c] = states();
    const s = (x: ProgressState) => serialize(x);
    expect(s(mergeProgress(a, b))).toBe(s(mergeProgress(b, a)));
    expect(s(mergeProgress(mergeProgress(a, b), c))).toBe(
      s(mergeProgress(a, mergeProgress(b, c))),
    );
    expect(s(mergeProgress(mergeProgress(a, c), b))).toBe(
      s(mergeProgress(mergeProgress(a, b), c)),
    );
    const ab = mergeProgress(a, b);
    expect(s(mergeProgress(ab, ab))).toBe(s(ab));
    expect(s(mergeProgress(ab, a))).toBe(s(ab));
  });

  it("round-trips through storage unchanged", () => {
    for (const x of states())
      expect(serialize(parseStored(serialize(x)).state)).toBe(serialize(x));
  });
});

describe("an export from the release before ids", () => {
  const NOW = Date.UTC(2026, 11, 20);

  it("imports with nothing lost", () => {
    const r = parseImportFile(V1_EXPORT, NOW);
    if (!r.ok) throw new Error(r.error);
    for (const k of LISTS) expect(r.state[k], k).toHaveLength(V1[k].length);
    expect(r.state.lastViewed).toMatchObject(V1.lastViewed);
    expect(r.state.mode).toMatchObject(V1.mode);
    expect(r.state.seen).toEqual(V1.seen);
    for (const k of LISTS)
      for (const rec of r.state[k] as Array<{ id?: string }>)
        expect(rec.id).toMatch(/^[a-z0-9]{6,24}$/);
    // Every field of every record came through.
    for (const k of LISTS)
      for (const [i, rec] of (V1[k] as object[]).entries())
        expect(
          (r.state[k] as object[]).some((x) =>
            Object.entries(rec).every(
              ([f, v]) =>
                JSON.stringify((x as Record<string, unknown>)[f]) ===
                JSON.stringify(v),
            ),
          ),
          `${k}[${i}]`,
        ).toBe(true);
  });

  it("adds nothing when imported twice", () => {
    const d = device("Europe/London");
    const r = parseImportFile(V1_EXPORT, NOW);
    if (!r.ok) throw new Error(r.error);
    on(d, () => combineProgress(r.state));
    const once = on(d, getProgress);
    on(d, () => combineProgress(r.state));
    expect(serialize(on(d, getProgress))).toBe(serialize(once));
  });

  it("after Replace, can't come back through a sync with another device", () => {
    const a = device("Europe/London");
    const b = device("Europe/London");
    const r = parseImportFile(V1_EXPORT, NOW);
    if (!r.ok) throw new Error(r.error);
    on(a, () => combineProgress(r.state));
    sync(a, b);
    on(a, () => replaceProgress(normalize({ ...EMPTY_PROGRESS })));
    sync(a, b);
    expect(on(b, getProgress).reads).toEqual([]);
    expect(on(b, getProgress).reset?.gen).toBe(1);
  });
});

describe("Codex on 233793c9", () => {
  it("puts the v1 copy back when even without it the store is full", () => {
    const d = device("Europe/London");
    d.data.set(PROGRESS_V1_KEY, JSON.stringify(V1));
    const full = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    const g = globalThis as Record<string, unknown>;
    const plain = g.localStorage as Storage;
    g.localStorage = {
      ...plain,
      getItem: plain.getItem,
      removeItem: plain.removeItem,
      setItem: (k: string, v: string) =>
        k === PROGRESS_KEY ? full() : plain.setItem(k, v),
    };
    on(d, () => recordIdeaRead("redeemer", "ruth", T));
    expect(d.data.get(PROGRESS_V1_KEY)).toBe(JSON.stringify(V1));
    expect(d.data.has(PROGRESS_KEY)).toBe(false);
  });

  it("Combine keeps everything from both, whatever either started over from", () => {
    const d = device("Europe/London");
    on(d, () => recordIdeaRead("loyal", "ruth", T));
    on(d, () => saveReflection("book-ruth", "Mine.", T));
    // A file from a browser that had Replaced (generation 1).
    const other = device("Europe/London");
    on(other, () => replaceProgress(normalize({ ...EMPTY_PROGRESS })));
    on(other, () => recordIdeaRead("glean", "ruth", T + 1));
    const file = on(other, getProgress);
    on(d, () => combineProgress(file));
    const s = on(d, getProgress);
    expect(s.reads.map((r) => r.idea)).toEqual(["loyal", "glean"]);
    expect(s.reflections).toHaveLength(1);
    // And the other way: a lower generation's records are kept too.
    on(other, () =>
      combineProgress(
        normalize({
          ...EMPTY_PROGRESS,
          reads: [{ idea: "redeemer", book: "ruth", at: T, day: "2026-12-20" }],
        }),
      ),
    );
    expect(
      on(other, getProgress)
        .reads.map((r) => r.idea)
        .sort(),
    ).toEqual(["glean", "redeemer"]);
    expect(serialize(combinedWith(file, file))).toBe(serialize(file));
  });

  it("merges a chapter the same in any grouping", () => {
    const ch = { book: "ruth", chapter: 1, day: "2026-12-20" };
    const listened = normalize({
      ...EMPTY_PROGRESS,
      chapters: [
        {
          ...ch,
          id: "chap000001",
          seq: 1,
          read: true,
          how: ["listened"],
          at: T,
        },
      ],
    });
    const unmarked = normalize({
      ...EMPTY_PROGRESS,
      chapters: [{ ...ch, id: "chap000002", seq: 2, read: false, at: T + 1 }],
    });
    const reread = normalize({
      ...EMPTY_PROGRESS,
      chapters: [{ ...ch, id: "chap000003", seq: 3, read: true, at: T + 2 }],
    });
    const left = mergeProgress(mergeProgress(listened, unmarked), reread);
    const right = mergeProgress(listened, mergeProgress(unmarked, reread));
    expect(serialize(left)).toBe(serialize(right));
    expect(left.chapters[0].how).toBeUndefined();
  });

  it("keeps a chapter's latest opening and a celebration's first showing", () => {
    const a = normalize({
      ...EMPTY_PROGRESS,
      seen: { "opened:ruth:1": 100, "station:ur": 100 },
    });
    const b = normalize({
      ...EMPTY_PROGRESS,
      seen: { "opened:ruth:1": 900, "station:ur": 900 },
    });
    expect(mergeProgress(a, b).seen).toEqual({
      "opened:ruth:1": 900,
      "station:ur": 100,
    });
    expect(mergeProgress(b, a).seen).toEqual({
      "opened:ruth:1": 900,
      "station:ur": 100,
    });
  });

  it("joins a newer build's lists from both copies", () => {
    const a = normalize({
      ...EMPTY_PROGRESS,
      extra: { prayers: [{ id: "p1", text: "A" }] },
    });
    const b = normalize({
      ...EMPTY_PROGRESS,
      extra: { prayers: [{ id: "p2", text: "B" }] },
    });
    const ab = mergeProgress(a, b);
    expect(ab.extra?.prayers).toEqual([
      { id: "p1", text: "A" },
      { id: "p2", text: "B" },
    ]);
    expect(serialize(ab)).toBe(serialize(mergeProgress(b, a)));
  });

  it("won't let a record claim a generation its copy hasn't reached", () => {
    const forged = normalize({
      ...EMPTY_PROGRESS,
      reads: [{ idea: "loyal", book: "ruth", at: T, day: "2026-12-20", g: 2 }],
    });
    expect(forged.reads[0].g).toBeUndefined();
    const d = device("Europe/London");
    on(d, () => combineProgress(forged));
    on(d, () => startOver(T + HOUR));
    on(d, () => syncProgress(forged));
    expect(on(d, getProgress).reads).toEqual([]);
  });

  it("keeps a way a chapter was finished on another device", () => {
    const ear = device("Europe/London");
    const tick = device("Asia/Tokyo");
    on(ear, () => markChapter("ruth", 2, true, T, "listened"));
    // Not yet synced: the other device ticks it read by hand, later.
    on(tick, () => markChapter("ruth", 2, true, T + HOUR));
    sync(ear, tick);
    for (const d of [ear, tick])
      expect(on(d, getProgress).chapters[0].how).toEqual(["listened"]);
    // An unmark seen by both still clears it.
    on(tick, () => markChapter("ruth", 2, false, T + 2 * HOUR));
    on(tick, () => markChapter("ruth", 2, true, T + 3 * HOUR));
    sync(ear, tick);
    for (const d of [ear, tick])
      expect(on(d, getProgress).chapters[0].how).toBeUndefined();
  });

  it("leaves a newer build's list as it is when both copies agree", () => {
    const list = [{ id: "p2" }, { id: "p1" }, 1, 1];
    const a = normalize({ ...EMPTY_PROGRESS, extra: { prayers: list } });
    expect(mergeProgress(a, a).extra?.prayers).toEqual(list);
  });

  it("writes a chapter's ways the same whichever copy came first", () => {
    const ch = { book: "ruth", chapter: 3, day: "2026-12-20", read: true };
    const a = normalize({
      ...EMPTY_PROGRESS,
      chapters: [{ ...ch, id: "chapread01", seq: 1, how: ["read"], at: T }],
    });
    const b = normalize({
      ...EMPTY_PROGRESS,
      chapters: [
        { ...ch, id: "chaplisten", seq: 2, how: ["listened"], at: T + 1 },
      ],
    });
    const ab = mergeProgress(a, b);
    expect(serialize(ab)).toBe(serialize(mergeProgress(b, a)));
    expect(serialize(parseStored(serialize(ab)).state)).toBe(serialize(ab));
    expect(ab.chapters[0].how).toEqual(["listened", "read"]);
  });

  it("won't let a chapter's history run ahead of the chapter", () => {
    const ch = { book: "ruth", chapter: 4, day: "2026-12-20" };
    const forged = {
      ...ch,
      id: "chapforged",
      seq: 1,
      read: false,
      at: T,
      cut: [1_000_000, 0],
    };
    const file = JSON.stringify({
      kind: "myrtle-progress",
      progress: { ...normalize({ ...EMPTY_PROGRESS }), chapters: [forged] },
    });
    expect(parseImportFile(file, T).ok).toBe(false);
    // Read from storage, the cut is held to the chapter's own stamp, so a
    // later read still counts its way.
    const stored = parseStored(
      JSON.stringify({
        ...normalize({ ...EMPTY_PROGRESS }),
        chapters: [forged],
      }),
    ).state;
    const later = normalize({
      ...EMPTY_PROGRESS,
      chapters: [
        {
          ...ch,
          id: "chaplater1",
          seq: 2,
          read: true,
          how: ["listened"],
          at: T + 1,
        },
      ],
    });
    expect(mergeProgress(stored, later).chapters[0].how).toEqual(["listened"]);
  });
});
