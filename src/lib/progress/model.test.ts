import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  EMPTY_PROGRESS,
  PROGRESS_KEY,
  PROGRESS_V1_KEY,
  mergeProgress,
  parseImportFile,
  parseStored,
  serialize,
  toExportFile,
  liveMarks,
  liveEchoes,
  normalize,
  isSiteHref,
  MAX_AHEAD_MS,
  MAX_IMPORT_BYTES,
  type ProgressState,
} from "./model";
import {
  CORRUPT_BACKUP_KEY,
  IMPORT_BACKUP_KEY,
  _resetStoreForTests,
  combineProgress,
  progressIsSaved,
  replaceProgress,
  undoImport,
  syncProgress,
  getProgress,
  markChapter,
  markSeen,
  removeMark,
  setMode,
  saveMark,
  recordIdeaRead,
  recordQuizAnswer,
  saveReflection,
  takeAccountCopy,
} from "./store";

/**
 * A value with the sync fields left out (a record's generated id, its seq and
 * generation, the clock), to compare with fixtures written without them.
 * Marks keep their own ids.
 */
function bare<T>(x: T): T {
  return JSON.parse(
    JSON.stringify(x, (k, v) =>
      k === "seq" || k === "g" || k === "clock" || k === "dev"
        ? undefined
        : k === "id" && typeof v === "string" && /^[a-z0-9]{11,12}$/.test(v)
          ? undefined
          : v,
    ),
  );
}

const utcDay = (at: number) => new Date(at).toISOString().slice(0, 10);

const READ = { idea: "loyal", book: "ruth", at: 1000, day: "1970-01-01" };
const ANSWER = {
  quiz: "loyal-quiz",
  q: "q1",
  book: "ruth",
  idea: "loyal",
  choice: 2,
  correct: true,
  at: 2000,
  day: "1970-01-01",
};
const NOTE = {
  session: "in-the-beginning",
  text: "Made to reflect someone.",
  at: 2500,
  day: "1970-01-01",
};
const CHAPTER = {
  book: "ruth",
  chapter: 4,
  read: true,
  at: 2600,
  day: "1970-01-01",
};
const ECHO = {
  book: "genesis",
  other: "romans",
  link: "Genesis 3:15 > Romans 16:20",
  chapter: 3,
  note: "The serpent crushed",
  at: 2700,
  day: "1970-01-01",
};
const GOOD: ProgressState = {
  v: 2,
  reads: [READ],
  answers: [ANSWER],
  milestones: [],
  reflections: [NOTE],
  chapters: [CHAPTER],
  marks: [],
  takes: [],
  echoes: [ECHO],
  uses: [],
  plans: [],
  lastViewed: {
    kind: "idea",
    id: "ruth/loyal",
    title: "Loyalty",
    href: "/read/ruth/loyal",
    at: 3000,
  },
  mode: null,
  seen: { "station:ur": 4000 },
};

describe("stored progress", () => {
  it("round-trips", () => {
    const back = parseStored(serialize(GOOD));
    expect(back.corrupt).toBe(false);
    expect(bare(back.state)).toEqual(GOOD);
    expect(parseStored(serialize(back.state)).state).toEqual(back.state);
  });
  it("starts fresh on missing, unreadable or unknown-version data", () => {
    expect(parseStored(null)).toEqual({
      state: EMPTY_PROGRESS,
      corrupt: false,
    });
    expect(parseStored("{not json").corrupt).toBe(true);
    expect(parseStored("[]").corrupt).toBe(true);
    expect(parseStored(JSON.stringify({ ...GOOD, v: 0 })).corrupt).toBe(true);
    // A newer build's value is read as far as it goes, and flagged so the
    // store never writes over it.
    const newer = parseStored(JSON.stringify({ ...GOOD, v: 99 }));
    expect(newer.corrupt).toBe(false);
    expect(newer.newer).toBe(true);
    expect(bare(newer.state.reads)).toEqual([READ]);
  });
  it("drops single bad records and keeps the rest", () => {
    const raw = JSON.stringify({
      ...GOOD,
      reads: [READ, { ...READ, idea: "Bad Id" }, "nope"],
      answers: [{ ...ANSWER, day: "yesterday" }, ANSWER],
      lastViewed: { ...GOOD.lastViewed, href: "https://evil.example" },
      seen: "nope",
    });
    const { state, corrupt } = parseStored(raw);
    expect(corrupt).toBe(false);
    expect(bare(state.reads)).toEqual([READ]);
    expect(bare(state.answers)).toEqual([ANSWER]);
    expect(state.lastViewed).toBeNull();
    expect(state.seen).toEqual({});
  });
  it("refuses a backslash path that a browser resolves off-site", () => {
    for (const href of ["/\\evil.example", "/read\\..\\x"]) {
      const raw = JSON.stringify({
        ...GOOD,
        lastViewed: { ...GOOD.lastViewed, href },
      });
      expect(parseStored(raw).state.lastViewed).toBeNull();
    }
  });
});

describe("merge", () => {
  it("unions records without duplicates and is order-independent", () => {
    const other: ProgressState = {
      ...EMPTY_PROGRESS,
      reads: [READ, { ...READ, idea: "glean", at: 5000 }],
      answers: [ANSWER, { ...ANSWER, at: 6000, correct: false }],
      lastViewed: { ...GOOD.lastViewed!, at: 9000, href: "/read/ruth" },
      seen: { "station:ur": 100, "award:seven-days": 200 },
    };
    const ab = mergeProgress(GOOD, other);
    expect(ab).toEqual(mergeProgress(other, GOOD));
    expect(ab.reads).toHaveLength(2);
    expect(ab.answers).toHaveLength(2);
    expect(ab.lastViewed?.href).toBe("/read/ruth");
    expect(ab.seen).toEqual({ "station:ur": 100, "award:seven-days": 200 });
    expect(bare(mergeProgress(GOOD, GOOD))).toEqual(GOOD);
  });
});

describe("cards earned by reading", () => {
  const TAKE = { idea: "glean", at: 3000, day: "1970-01-01" };
  it("reads older values that have none", () => {
    const old: Record<string, unknown> = { ...GOOD };
    delete old.takes;
    expect(parseStored(JSON.stringify(old)).state.takes).toEqual([]);
  });
  it("keeps the first take of each idea, and merges by union", () => {
    const other: ProgressState = {
      ...EMPTY_PROGRESS,
      takes: [
        { ...TAKE, at: 2000 },
        { ...TAKE, idea: "redeemer" },
      ],
    };
    const ab = mergeProgress({ ...GOOD, takes: [TAKE] }, other);
    expect(ab).toEqual(mergeProgress(other, { ...GOOD, takes: [TAKE] }));
    expect(bare(ab.takes)).toEqual([
      { ...TAKE, at: 2000 },
      { ...TAKE, idea: "redeemer" },
    ]);
  });
  it("keeps one taken by choice over an earlier one the deck gave", () => {
    const a = { ...GOOD, takes: [TAKE] };
    const b = {
      ...EMPTY_PROGRESS,
      takes: [{ ...TAKE, at: 2000, given: true as const }],
    };
    expect(bare(mergeProgress(a, b).takes)).toEqual([TAKE]);
    expect(mergeProgress(a, b)).toEqual(mergeProgress(b, a));
  });
});

describe("reflections", () => {
  it("reads older values that have none", () => {
    const old: Record<string, unknown> = { ...GOOD };
    delete old.reflections;
    expect(parseStored(JSON.stringify(old)).state.reflections).toEqual([]);
    const file = JSON.stringify({ kind: "myrtle-progress", progress: old });
    const r = parseImportFile(file);
    expect(r.ok && r.state.reflections).toEqual([]);
  });
  it("drops a bad note and keeps the rest", () => {
    const raw = JSON.stringify({
      ...GOOD,
      reflections: [NOTE, { ...NOTE, session: "x", text: "a".repeat(2001) }],
    });
    expect(bare(parseStored(raw).state.reflections)).toEqual([NOTE]);
  });
  it("keeps the latest note per session, and merges by union", () => {
    const later = { ...NOTE, text: "Second thoughts.", at: 9000 };
    const other: ProgressState = {
      ...EMPTY_PROGRESS,
      reflections: [later, { ...NOTE, session: "flood-and-tower" }],
    };
    const ab = mergeProgress(GOOD, other);
    expect(ab).toEqual(mergeProgress(other, GOOD));
    expect(ab.reflections).toHaveLength(2);
    expect(
      ab.reflections.find((r) => r.session === "in-the-beginning")?.text,
    ).toBe("Second thoughts.");
  });
  it("stacks a later day's answer over the earlier one; the same day replaces", () => {
    const sameDay = { ...NOTE, text: "Edited.", at: NOTE.at + 10 };
    const nextDay = {
      ...NOTE,
      text: "Read it again.",
      at: NOTE.at + 86_400_000,
      day: "1970-01-02",
      prompt: "What stayed with you?",
    };
    const ab = mergeProgress(GOOD, {
      ...EMPTY_PROGRESS,
      reflections: [sameDay, nextDay],
    });
    expect(ab.reflections.map((r) => r.text)).toEqual([
      "Edited.",
      "Read it again.",
    ]);
    expect(ab.reflections[1].prompt).toBe("What stayed with you?");
  });
  it("travels in export and import", () => {
    const r = parseImportFile(toExportFile(GOOD, 0));
    expect(r.ok && bare(r.state.reflections)).toEqual([NOTE]);
  });
});

describe("import", () => {
  it("accepts an exported file", () => {
    const r = parseImportFile(toExportFile(GOOD, Date.UTC(2026, 11, 5)));
    expect(r.ok && bare(r.state)).toEqual(GOOD);
    expect(r).toMatchObject({
      ok: true,
      exportedAt: "2026-12-05T00:00:00.000Z",
      counts: { reads: 1, answers: 1 },
    });
  });
  it("rejects anything that isn't a valid progress file, with a plain reason", () => {
    const bad = (text: string) => {
      const r = parseImportFile(text);
      expect(r.ok).toBe(false);
      return r.ok ? "" : r.error;
    };
    expect(bad("hello")).toMatch(/isn't readable JSON/);
    expect(bad(JSON.stringify(GOOD))).toMatch(/doesn't look like/);
    expect(
      bad(JSON.stringify({ kind: "myrtle-progress", progress: { v: 3 } })),
    ).toMatch(/version/);
    expect(
      bad(
        JSON.stringify({
          kind: "myrtle-progress",
          progress: { ...GOOD, reads: [{ ...READ, at: -1 }] },
        }),
      ),
    ).toMatch(/damaged/);
  });
});

describe("chapters", () => {
  it("reads older values that have none", () => {
    const old: Record<string, unknown> = { ...GOOD };
    delete old.chapters;
    expect(parseStored(JSON.stringify(old)).state.chapters).toEqual([]);
  });
  it("drops a bad mark and keeps the rest", () => {
    const raw = JSON.stringify({
      ...GOOD,
      chapters: [
        CHAPTER,
        { ...CHAPTER, chapter: 0 },
        { ...CHAPTER, book: "X" },
      ],
    });
    expect(bare(parseStored(raw).state.chapters)).toEqual([CHAPTER]);
  });
  it("keeps the latest mark per chapter, order-independent", () => {
    const unmark = { ...CHAPTER, read: false, at: 9000 };
    const tie = { ...CHAPTER, read: false, at: CHAPTER.at };
    const other: ProgressState = {
      ...EMPTY_PROGRESS,
      chapters: [unmark, { ...CHAPTER, chapter: 1 }],
    };
    const ab = mergeProgress(GOOD, other);
    expect(ab).toEqual(mergeProgress(other, GOOD));
    expect(ab.chapters).toHaveLength(2);
    expect(ab.chapters.find((c) => c.chapter === 4)?.read).toBe(false);
    const t = mergeProgress(GOOD, { ...EMPTY_PROGRESS, chapters: [tie] });
    expect(t).toEqual(
      mergeProgress({ ...EMPTY_PROGRESS, chapters: [tie] }, GOOD),
    );
    expect(t.chapters[0].read).toBe(true);
  });
  it("travels in export and import", () => {
    const r = parseImportFile(toExportFile(GOOD, 0));
    expect(r.ok && bare(r.state.chapters)).toEqual([CHAPTER]);
  });
});

const MARK = {
  id: "abc123",
  book: "genesis",
  chapter: 1,
  from: 3,
  to: 5,
  tone: "sage" as const,
  note: "Light first, before the sun.",
  at: 2700,
  day: "1970-01-01",
};

describe("marks", () => {
  it("reads older values that have none", () => {
    const old: Record<string, unknown> = { ...GOOD };
    delete old.marks;
    expect(parseStored(JSON.stringify(old)).state.marks).toEqual([]);
  });
  it("drops a bad mark and keeps the rest", () => {
    const raw = JSON.stringify({
      ...GOOD,
      marks: [
        MARK,
        { ...MARK, id: "x2y3z4", from: 6 },
        { ...MARK, tone: "red" },
      ],
    });
    expect(parseStored(raw).state.marks).toEqual([MARK]);
  });
  it("keeps the latest edit, and a removal survives a merge", () => {
    const edit = { ...MARK, tone: "rose" as const, at: 5000 };
    const gone = { ...MARK, gone: true as const, at: 6000 };
    const a = { ...GOOD, marks: [MARK, edit] };
    const b = { ...EMPTY_PROGRESS, marks: [gone] };
    expect(mergeProgress(a, GOOD).marks).toEqual([edit]);
    const ab = mergeProgress(a, b);
    expect(ab).toEqual(mergeProgress(b, a));
    expect(liveMarks(ab)).toEqual([]);
    const tie = { ...MARK, gone: true as const };
    expect(
      mergeProgress(
        { ...GOOD, marks: [MARK] },
        { ...EMPTY_PROGRESS, marks: [tie] },
      ).marks,
    ).toEqual([tie]);
  });
  it("travels in export and import", () => {
    const r = parseImportFile(toExportFile({ ...GOOD, marks: [MARK] }, 0));
    expect(r.ok && bare(r.state.marks)).toEqual([MARK]);
  });
});

describe("store", () => {
  let data: Map<string, string>;
  beforeEach(() => {
    data = new Map();
    const g = globalThis as Record<string, unknown>;
    g.localStorage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
    g.window = {
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    g.Event = class {
      constructor(public type: string) {}
    };
    _resetStoreForTests();
  });
  afterEach(() => {
    const g = globalThis as Record<string, unknown>;
    delete g.localStorage;
    delete g.window;
  });

  it("credits a read once per idea per day", () => {
    const at = new Date(2026, 11, 1, 9).getTime();
    expect(recordIdeaRead("loyal", "ruth", at)).toBe(true);
    expect(recordIdeaRead("loyal", "ruth", at + 60_000)).toBe(false);
    expect(recordIdeaRead("loyal", "ruth", at + 86_400_000)).toBe(false);
    expect(getProgress().reads).toHaveLength(2);
    expect(JSON.parse(data.get(PROGRESS_KEY)!).reads).toHaveLength(2);
  });
  it("saves a session note, the latest replacing the last", () => {
    const at = new Date(2026, 11, 1, 9).getTime();
    saveReflection("in-the-beginning", "First", at);
    saveReflection("in-the-beginning", "Second", at + 1000);
    saveReflection("flood-and-tower", "x".repeat(3000), at + 2000);
    const notes = getProgress().reflections;
    expect(notes).toHaveLength(2);
    expect(notes[0].text).toBe("Second");
    expect(notes[1].text).toHaveLength(2000);
  });
  it("marks a chapter read and unmarks it", () => {
    const at = new Date(2026, 11, 1, 9).getTime();
    markChapter("ruth", 1, true, at);
    markChapter("ruth", 2, true, at + 1000);
    markChapter("ruth", 1, false, at + 2000);
    const marks = getProgress().chapters;
    expect(marks).toHaveLength(2);
    expect(marks.find((c) => c.chapter === 1)?.read).toBe(false);
  });
  it("adds up how a chapter was finished until it is unmarked", () => {
    const at = new Date(2026, 11, 1, 9).getTime();
    markChapter("ruth", 1, true, at, "read");
    markChapter("ruth", 1, true, at + 1000, "listened");
    markChapter("ruth", 1, true, at + 2000);
    expect(getProgress().chapters[0].how).toEqual(["listened", "read"]);
    markChapter("ruth", 1, false, at + 3000);
    markChapter("ruth", 1, true, at + 4000, "listened");
    expect(getProgress().chapters[0].how).toEqual(["listened"]);
  });
  it("keeps the latest mode, in a merge too", () => {
    setMode("scholar", 5000);
    const here = getProgress();
    expect(here.mode).toEqual({ mode: "scholar", at: 5000, seq: 1 });
    const there = {
      ...here,
      mode: { mode: "explorer" as const, at: 6000, seq: 2 },
    };
    expect(mergeProgress(here, there).mode?.mode).toBe("explorer");
    expect(mergeProgress(there, here).mode?.mode).toBe("explorer");
  });
  it("saves a run of verses, edits it, and removes it", () => {
    const at = new Date(2026, 11, 1, 9).getTime();
    saveMark(
      { id: "m1m1m1", book: "genesis", chapter: 1, from: 5, to: 3, note: "  " },
      at,
    );
    expect(liveMarks(getProgress())).toMatchObject([{ from: 3, to: 5 }]);
    expect(getProgress().marks[0].note).toBeUndefined();
    saveMark(
      {
        id: "m1m1m1",
        book: "genesis",
        chapter: 1,
        from: 3,
        to: 5,
        tone: "gilt",
      },
      at + 1,
    );
    expect(getProgress().marks).toHaveLength(1);
    expect(getProgress().marks[0].tone).toBe("gilt");
    removeMark("m1m1m1", at + 2);
    expect(liveMarks(getProgress())).toEqual([]);
  });
  it("keeps a copy of unreadable data before overwriting it", () => {
    data.set(PROGRESS_KEY, "{broken");
    expect(getProgress()).toEqual(EMPTY_PROGRESS);
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    expect(data.get(CORRUPT_BACKUP_KEY)).toBe("{broken");
    expect(getProgress().answers).toHaveLength(1);
  });
});

describe("saved echoes", () => {
  it("keeps the latest edit of an echo, and a removal wins a tie", () => {
    const edited = { ...ECHO, note: "Later thought", at: 2800 };
    const gone = { ...ECHO, note: undefined, gone: true as const, at: 2800 };
    const a = { ...GOOD, echoes: [ECHO, edited] };
    expect(bare(normalize(a).echoes)).toEqual([edited]);
    const b = mergeProgress(
      { ...GOOD, echoes: [edited] },
      { ...GOOD, echoes: [gone] },
    );
    expect(b.echoes).toHaveLength(1);
    expect(b.echoes[0].gone).toBe(true);
    expect(liveEchoes(b)).toEqual([]);
  });

  it("reads a file from before saved echoes", () => {
    const { echoes: _gone, ...old } = GOOD;
    const got = parseStored(JSON.stringify(old));
    expect(got.corrupt).toBe(false);
    expect(got.state.echoes).toEqual([]);
  });
});

describe("import hardening (2026-12-18 security review)", () => {
  const NOW = Date.UTC(2026, 11, 19);
  const file = (p: Partial<ProgressState> & Record<string, unknown>) =>
    JSON.stringify({ kind: "myrtle-progress", progress: { ...GOOD, ...p } });

  it("refuses a celebration key every object inherits, and merges by own keys", () => {
    for (const k of ["constructor", "toString", "__proto__x", "x"]) {
      const r = parseImportFile(file({ seen: { [k]: 5 } }), NOW);
      expect(r.ok).toBe(false);
    }
    const here = { ...EMPTY_PROGRESS, seen: { "station:ur": 9 } };
    const there = {
      ...EMPTY_PROGRESS,
      seen: { "station:ur": 4, "seal:ruth:gold": 7 },
    };
    expect(mergeProgress(here, there).seen).toEqual({
      "station:ur": 4,
      "seal:ruth:gold": 7,
    });
  });
  it("keeps the good celebration keys of a stored map, not none", () => {
    const raw = JSON.stringify({
      ...GOOD,
      seen: { constructor: null, "station:ur": 4000, "opened:ruth:2": 20 },
    });
    expect(parseStored(raw, NOW).state.seen).toEqual({
      "station:ur": 4000,
      "opened:ruth:2": 20,
    });
  });
  it("refuses a file with a record dated more than a day ahead", () => {
    const ahead = NOW + MAX_AHEAD_MS + 1;
    const r = parseImportFile(
      file({ chapters: [{ ...CHAPTER, read: false, at: ahead }] }),
      NOW,
    );
    expect(r.ok).toBe(false);
    expect(r.ok ? "" : r.error).toMatch(/future/);
    expect(
      parseImportFile(file({ seen: { "station:ur": ahead } }), NOW).ok,
    ).toBe(false);
    expect(
      parseImportFile(
        file({ reads: [{ ...READ, at: NOW + 1000, day: utcDay(NOW) }] }),
        NOW,
      ).ok,
    ).toBe(true);
  });
  it("brings a stored record from a wrong clock back to now", () => {
    const raw = JSON.stringify({
      ...GOOD,
      chapters: [{ ...CHAPTER, read: false, at: 9e15 }],
    });
    const s = parseStored(raw, NOW).state;
    expect(s.chapters[0].at).toBe(NOW);
    // so a later mark wins again
    const later = { ...CHAPTER, read: true, at: NOW + 5 };
    expect(
      normalize({ ...s, chapters: [...s.chapters, later] }).chapters[0].read,
    ).toBe(true);
  });
  it("refuses a file whose calendar day is far ahead", () => {
    const r = parseImportFile(
      file({ answers: [{ ...ANSWER, at: NOW, day: "2031-01-01" }] }),
      NOW,
    );
    expect(r.ok).toBe(false);
  });
  it("keeps two answers from a wrong clock as two, in order, dated today", () => {
    const raw = JSON.stringify({
      ...GOOD,
      answers: [
        { ...ANSWER, at: 9e15, day: "2255-03-01", correct: false },
        { ...ANSWER, at: 9e15 + 60_000, day: "2255-03-01", correct: true },
      ],
    });
    const a = parseStored(raw, NOW).state.answers;
    expect(a).toHaveLength(2);
    expect(a.map((r) => r.at).sort((x, y) => x - y)).toEqual([NOW, NOW + 1]);
    expect(a.find((r) => r.at === NOW + 1)?.correct).toBe(true);
    for (const r of a) expect(r.day <= "2026-12-20").toBe(true);
  });
  it("lets a file as big as Myrtle's own download through", () => {
    expect(MAX_IMPORT_BYTES).toBeGreaterThan(5_000_000 * 1.5);
  });
  it("refuses a too-large file and caps every list", () => {
    expect(parseImportFile("x".repeat(MAX_IMPORT_BYTES + 1), NOW).ok).toBe(
      false,
    );
    // Small enough to fit under the size limit, too many to read.
    const seen = Object.fromEntries(
      Array.from({ length: 100_001 }, (_, i) => [`a:${i}`, 1]),
    );
    expect(parseImportFile(file({ seen }), NOW)).toMatchObject({
      ok: false,
      error: expect.stringMatching(/too many/),
    });
  });
  it("only counts a link on this site as one", () => {
    const o = "https://myrtlebible.org";
    expect(isSiteHref("/read/ruth/loyal", o)).toBe(true);
    expect(isSiteHref("/\\evil.example/x", o)).toBe(false);
    expect(isSiteHref("//evil.example/x", o)).toBe(false);
    expect(isSiteHref("https://evil.example/", o)).toBe(false);
  });
});

describe("import, undo and a full store", () => {
  let data: Map<string, string>;
  let full = false;
  beforeEach(() => {
    data = new Map();
    full = false;
    const g = globalThis as Record<string, unknown>;
    g.localStorage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (full) throw new DOMException("full", "QuotaExceededError");
        data.set(k, v);
      },
      removeItem: (k: string) => void data.delete(k),
    };
    g.window = {
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    g.Event = class {
      constructor(public type: string) {}
    };
    _resetStoreForTests();
  });
  afterEach(() => {
    const g = globalThis as Record<string, unknown>;
    delete g.localStorage;
    delete g.window;
  });

  it("keeps a copy before Replace, and Undo import puts it back", () => {
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    const before = getProgress();
    expect(replaceProgress({ ...EMPTY_PROGRESS, reads: [READ] })).toBe("saved");
    expect(getProgress().answers).toHaveLength(0);
    expect(data.has(IMPORT_BACKUP_KEY)).toBe(true);
    expect(undoImport()).toBe("undone");
    const after = getProgress();
    expect(after.answers.map((a) => a.id)).toEqual(
      before.answers.map((a) => a.id),
    );
    expect(after.reads).toHaveLength(0);
    expect(data.has(IMPORT_BACKUP_KEY)).toBe(false);
    expect(undoImport()).toBe("none");
  });
  it("takes another account's copy whole, the old version 1 key with it (account-sync)", () => {
    data.set(
      PROGRESS_V1_KEY,
      JSON.stringify({
        v: 1,
        reads: [
          { idea: "x", book: "ruth", session: "s", at: 1, day: "1970-01-01" },
        ],
      }),
    );
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    expect(takeAccountCopy({ ...EMPTY_PROGRESS, reads: [READ] })).toBe(true);
    expect(data.has(PROGRESS_V1_KEY)).toBe(false);
    _resetStoreForTests();
    expect(getProgress().answers).toHaveLength(0);
    expect(getProgress().reads.map((r) => r.idea)).toEqual([READ.idea]);
  });
  it("Undo import outranks a copy that already carried the import (account-sync)", () => {
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    combineProgress({ ...EMPTY_PROGRESS, reads: [READ] });
    // The account now holds the combined copy, as a sync would leave it.
    const synced = getProgress();
    expect(undoImport()).toBe("undone");
    syncProgress(synced);
    expect(getProgress().reads).toHaveLength(0);
    expect(getProgress().answers).toHaveLength(1);
  });
  it("still undoes after an award the import earned is marked seen", () => {
    replaceProgress({ ...EMPTY_PROGRESS, reads: [READ] });
    markSeen(["station:eden"]);
    expect(undoImport()).toBe("undone");
  });
  it("won't undo once progress has moved on since the import", () => {
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    replaceProgress({ ...EMPTY_PROGRESS, reads: [READ] });
    recordQuizAnswer({ ...ANSWER, q: "later", at: 6000 });
    expect(undoImport()).toBe("changed");
    expect(getProgress().answers).toHaveLength(1);
    expect(getProgress().reads).toHaveLength(1);
  });
  it("keeps the copy when Undo can't save, so nothing is lost", () => {
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    replaceProgress({ ...EMPTY_PROGRESS, reads: [READ] });
    full = true;
    expect(undoImport()).toBe("not-saved");
    expect(getProgress().answers).toHaveLength(1);
    expect(progressIsSaved()).toBe(false);
    expect(data.has(IMPORT_BACKUP_KEY)).toBe(true);
  });
  it("keeps this page view's progress when the store is full", () => {
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    full = true;
    recordQuizAnswer({ ...ANSWER, q: "next", at: 6000 });
    expect(getProgress().answers).toHaveLength(2);
    expect(progressIsSaved()).toBe(false);
    full = false;
    recordQuizAnswer({ ...ANSWER, q: "third", at: 7000 });
    expect(JSON.parse(data.get(PROGRESS_KEY)!).answers).toHaveLength(3);
    expect(progressIsSaved()).toBe(true);
  });
  it("undoes a Combine too", () => {
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    expect(combineProgress({ ...EMPTY_PROGRESS, reads: [READ] })).toBe("saved");
    expect(getProgress().reads).toHaveLength(1);
    undoImport();
    expect(getProgress().reads).toHaveLength(0);
    expect(getProgress().answers).toHaveLength(1);
  });
  it("imports nothing when there's no room for the copy", () => {
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    full = true;
    expect(replaceProgress(EMPTY_PROGRESS)).toBe("no-room");
    expect(getProgress().answers).toHaveLength(1);
  });
  it("says when the import wasn't saved, and a full store doesn't latch", () => {
    let calls = 0;
    const g = globalThis as {
      localStorage: { setItem: (k: string, v: string) => void };
    };
    g.localStorage.setItem = (k, v) => {
      calls++;
      if (k === PROGRESS_KEY && calls < 3)
        throw new DOMException("full", "QuotaExceededError");
      data.set(k, v);
    };
    expect(combineProgress({ ...EMPTY_PROGRESS, reads: [READ] })).toBe(
      "not-saved",
    );
    expect(progressIsSaved()).toBe(false);
    expect(getProgress().reads).toHaveLength(1);
    recordQuizAnswer({ ...ANSWER, at: 5000 });
    const stored = JSON.parse(data.get(PROGRESS_KEY)!);
    expect(stored.answers).toHaveLength(1);
    expect(stored.reads).toHaveLength(1);
    expect(progressIsSaved()).toBe(true);
  });
});
