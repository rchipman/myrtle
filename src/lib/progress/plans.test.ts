import { describe, expect, it } from "vitest";
import { addDays, daysBetween, type Day } from "./dates";
import {
  EMPTY_PROGRESS,
  mergeProgress,
  normalize,
  PLAN_MAX_DAYS,
  PlanRecord,
  type ProgressState,
} from "./model";
import { stopFinishedKey, type PathInfo } from "./path";
import {
  endFor,
  moveEnd,
  pastPlans,
  planDays,
  planDone,
  planParts,
  planStatus,
  runningPlan,
  splitEvenly,
  spreadLeft,
  type PlanCatalog,
  type PlanDone,
  type PlanPart,
  changeEnd,
  lastDay,
  resumePlan,
} from "./plans";

const at = (day: Day) => Date.parse(`${day}T12:00:00`);

const stop = (id: string, ideas: string[], minutes = 10) => ({
  id,
  title: id,
  era: "e",
  minutes,
  ideas,
  cards: ideas.map((idea) => ({ idea, quiz: `q-${idea}`, questions: ["a"] })),
});
const road: PathInfo = {
  id: "road",
  title: "Road",
  summary: "",
  sessions: [stop("one", ["i1", "i2"]), stop("two", ["i3"])],
  sideStops: [{ ...stop("aside", ["i4"]), after: "one" }],
};
const catalog: PlanCatalog = {
  books: [
    { id: "genesis", testament: "OT", chapters: [4, 4, 4, 4, 4, 4] },
    { id: "ruth", testament: "OT", chapters: [3, 3, 3, 3] },
    { id: "john", testament: "NT", chapters: [5, 5] },
  ],
  ideas: [
    { id: "i1", book: "genesis", minutes: 1 },
    { id: "i2", book: "ruth", minutes: 1 },
  ],
  paths: [road],
};

const plan = (p: Partial<PlanRecord> = {}): PlanRecord => ({
  id: "plan000001",
  seq: 1,
  what: ["book:genesis"],
  start: "2027-01-01",
  end: "2027-01-06",
  begun: [1, at("2027-01-01")],
  at: at("2027-01-01"),
  day: "2027-01-01",
  ...p,
});
const progress = (p: Partial<ProgressState>): ProgressState =>
  normalize({ ...EMPTY_PROGRESS, ...p });
const chapter = (book: string, n: number, day: Day, read = true) => ({
  book,
  chapter: n,
  read,
  at: at(day),
  day,
});
const read = (idea: string, day: Day, session?: string, book = "genesis") => ({
  idea,
  book,
  ...(session && { session }),
  at: at(day),
  day,
});
const doneOn = (parts: PlanPart[], days: Record<number, Day>): PlanDone =>
  new Map(Object.entries(days).map(([i, d]) => [parts[Number(i)].key, d]));
const shape = (days: Array<{ parts: PlanPart[] }>) =>
  days.map((d) => d.parts.length);

describe("planParts", () => {
  it("lists a plan's parts in reading order, each once", () => {
    const keys = (...what: string[]) =>
      planParts(what, catalog).map((p) => p.key);
    expect(keys("bible")).toHaveLength(12);
    expect(keys("testament:nt")).toEqual(["chapter:john:1", "chapter:john:2"]);
    expect(keys("book:john", "bible")).toHaveLength(12);
    expect(keys("book:john", "bible")[0]).toBe("chapter:john:1");
    expect(keys("ideas")).toEqual(["idea:genesis:i1", "idea:ruth:i2"]);
  });

  it("holds a path's road and not its side stops", () => {
    expect(planParts(["path:road"], catalog).map((p) => p.key)).toEqual([
      "stop:road:one",
      "stop:road:two",
    ]);
  });

  it("adds nothing for a name it doesn't know", () => {
    const names = ["path:gone", "podcasts", "book:x", "ideas:ruth", "bible:x"];
    expect(planParts(names, catalog)).toEqual([]);
  });
});

describe("splitEvenly", () => {
  const mins = (...ms: number[]) => ms.map((minutes) => ({ minutes }));
  const sums = (days: Array<Array<{ minutes: number }>>) =>
    days.map((d) => d.reduce((n, p) => n + p.minutes, 0));

  it("goes by minutes, not by how many parts", () => {
    expect(sums(splitEvenly(mins(10, 2, 2, 2, 2, 2, 10), 3))).toEqual([
      10, 10, 10,
    ]);
  });

  it("gives every day something when there is enough, even past a long part", () => {
    expect(splitEvenly(mins(100, 1, 1, 1), 4).map((d) => d.length)).toEqual([
      1, 1, 1, 1,
    ]);
    expect(splitEvenly(mins(1, 1, 1, 100), 4).map((d) => d.length)).toEqual([
      1, 1, 1, 1,
    ]);
  });

  it("spaces fewer parts than days, from the first day", () => {
    expect(splitEvenly(mins(20, 20, 20), 6).map((d) => d.length)).toEqual([
      1, 0, 1, 0, 1, 0,
    ]);
  });

  it("holds up with nothing to share or nowhere to put it", () => {
    expect(splitEvenly([], 2)).toEqual([[], []]);
    expect(splitEvenly(mins(1), 0)).toEqual([]);
  });
});

describe("endFor", () => {
  const parts = planParts(["book:genesis"], catalog); // 24 minutes

  it("ends when the minutes a day have covered it", () => {
    expect(endFor(parts, "2027-01-01", 4)).toBe("2027-01-06");
    expect(endFor(parts, "2027-01-01", 5)).toBe("2027-01-05");
    expect(endFor(parts, "2027-01-01", 600)).toBe("2027-01-01");
  });

  it("never runs past the longest a plan can be", () => {
    const long = [{ ...parts[0], minutes: 1e6 }];
    const end = endFor(long, "2027-01-01", 1);
    expect(daysBetween("2027-01-01", end)).toBe(PLAN_MAX_DAYS - 1);
    expect(PlanRecord.safeParse(plan({ end })).success).toBe(true);
  });
});

describe("planDone", () => {
  const all = planParts(["bible", "ideas", "path:road"], catalog);
  const done = (p: Partial<ProgressState>, start = "2027-01-10") =>
    Object.fromEntries(planDone({ start }, all, progress(p), catalog));

  it("counts chapters still marked read since the first day", () => {
    expect(
      done({
        chapters: [
          chapter("genesis", 1, "2027-01-09"),
          chapter("genesis", 2, "2027-01-10"),
          chapter("genesis", 3, "2027-01-12"),
          chapter("genesis", 3, "2027-01-13", false),
        ],
      }),
    ).toEqual({ "chapter:genesis:2": "2027-01-10" });
  });

  it("counts an idea's own reads, its first since the start, not a stop's", () => {
    expect(
      done({
        reads: [
          read("i1", "2027-01-02"),
          read("i1", "2027-01-14"),
          read("i1", "2027-01-12"),
          read("i2", "2027-01-12", "one", "ruth"),
        ],
      }),
    ).toEqual({ "idea:genesis:i1": "2027-01-12" });
  });

  it("counts a stop on the day of its stamp", () => {
    const seen = { [stopFinishedKey("road", "two")]: at("2027-01-15") };
    expect(done({ seen })).toEqual({ "stop:road:two": "2027-01-15" });
  });

  it("counts a stop stamped before the plan once it is read again whole", () => {
    const seen = { [stopFinishedKey("road", "one")]: at("2026-12-01") };
    const old = [
      read("i1", "2026-12-01", "one"),
      read("i2", "2026-12-01", "one"),
    ];
    expect(done({ seen, reads: old })).toEqual({});
    const half = [...old, read("i1", "2027-01-11", "one")];
    expect(done({ seen, reads: half })).toEqual({});
    const whole = [...half, read("i2", "2027-01-12", "one")];
    expect(done({ seen, reads: whole })).toEqual({
      "stop:road:one": "2027-01-12",
    });
  });

  it("counts a stamp on the reader's day, whatever zone it is read in", () => {
    // 00:30 on the 10th in Tokyo, the plan's first day
    const t = Date.UTC(2027, 0, 9, 15, 30);
    const seen = { [stopFinishedKey("road", "two")]: t };
    const reads = [{ ...read("i3", "2027-01-10", "two"), at: t - 60_000 }];
    const tz = process.env.TZ;
    try {
      for (const zone of ["Asia/Tokyo", "Europe/London"]) {
        process.env.TZ = zone;
        expect(done({ seen, reads }), zone).toEqual({
          "stop:road:two": "2027-01-10",
        });
      }
    } finally {
      process.env.TZ = tz;
    }
  });

  it("wins a stop again only with every latest answer right", () => {
    const two: PathInfo = {
      ...road,
      sessions: [
        {
          ...stop("one", ["i1"]),
          cards: [{ idea: "i1", quiz: "q-i1", questions: ["a", "b"] }],
        },
      ],
    };
    const answer = (q: string, correct: boolean, day: Day) => ({
      quiz: "q-i1",
      q,
      book: "genesis",
      idea: "i1",
      choice: 0,
      correct,
      session: "one",
      at: at(day),
      day,
    });
    const stops = (answers: ProgressState["answers"]) =>
      Object.fromEntries(
        planDone(
          { start: "2027-01-10" },
          planParts(["path:road"], { ...catalog, paths: [two] }),
          progress({
            seen: { [stopFinishedKey("road", "one")]: at("2026-12-01") },
            answers,
          }),
          { paths: [two] },
        ),
      );
    const some = [
      answer("a", true, "2027-01-11"),
      answer("a", false, "2027-01-12"),
      answer("b", true, "2027-01-13"),
    ];
    expect(stops(some)).toEqual({});
    expect(stops([...some, answer("a", true, "2027-01-14")])).toEqual({
      "stop:road:one": "2027-01-14",
    });
  });

  it("counts a stop won by its questions, as its path does", () => {
    const answer = {
      quiz: "q-i3",
      q: "a",
      book: "genesis",
      idea: "i3",
      choice: 0,
      correct: true,
      session: "two",
      at: at("2027-01-16"),
      day: "2027-01-16",
    };
    expect(done({ answers: [answer] })).toEqual({
      "stop:road:two": "2027-01-16",
    });
  });
});

describe("a plan's days", () => {
  const parts = planParts(["book:genesis"], catalog);

  it("counts reading ahead, and asks for the next part", () => {
    const s = planStatus(
      plan(),
      parts,
      doneOn(parts, { 0: "2027-01-01", 1: "2027-01-01", 2: "2027-01-01" }),
      "2027-01-02",
    );
    expect(s.behind).toEqual([]);
    expect(s.ahead.map((p) => p.key)).toEqual(["chapter:genesis:3"]);
    expect(s.today?.parts.map((p) => p.key)).toEqual(["chapter:genesis:2"]);
    expect(s.next?.key).toBe("chapter:genesis:4");
    expect(s.left).toBe(3);
    expect(s.minutesLeft).toBe(12);
  });

  it("has no today before it starts or after it ends", () => {
    const none: PlanDone = new Map();
    expect(planStatus(plan(), parts, none, "2026-12-31").today).toBeNull();
    expect(planStatus(plan(), parts, none, "2027-01-07").today).toBeNull();
    expect(planStatus(plan(), parts, none, "2027-01-07").behind).toHaveLength(
      6,
    );
  });

  it("is finished when all is read, and stays so when the content grows", () => {
    const all = doneOn(parts, {
      0: "2027-01-01",
      1: "2027-01-01",
      2: "2027-01-02",
      3: "2027-01-02",
      4: "2027-01-02",
      5: "2027-01-02",
    });
    expect(planStatus(plan(), parts, all, "2027-01-02").finished).toBe(true);
    const more = [...parts, ...planParts(["book:john"], catalog)];
    const day = "2027-01-03";
    expect(planStatus(plan(), more, all, day).finished).toBe(false);
    expect(
      planStatus(plan({ closed: "finished" }), more, all, day).finished,
    ).toBe(true);
    expect(planStatus(plan(), [], new Map(), day).finished).toBe(false);
  });
});

describe("catching up", () => {
  const parts = planParts(["book:genesis"], catalog);
  // one chapter a day for six days; two read on the first, then nothing
  const done = doneOn(parts, { 0: "2027-01-01", 1: "2027-01-01" });

  it("spreads what is left over the days that remain", () => {
    const today = "2027-01-05";
    expect(planStatus(plan(), parts, done, today).behind).toHaveLength(2);
    const caught = plan({ ...spreadLeft(plan(), today) });
    const s = planStatus(caught, parts, done, today);
    expect(s.behind).toEqual([]);
    expect(shape(s.days)).toEqual([2, 0, 0, 0, 2, 2]);
    expect(s.days.flatMap((d) => d.parts)).toEqual(parts);
  });

  it("has no days left to spread over once the plan has ended", () => {
    expect(spreadLeft(plan(), "2027-01-06")).toEqual({ from: "2027-01-06" });
    expect(spreadLeft(plan(), "2027-01-07")).toBeNull();
  });

  it("moves the end and keeps the pace, during the plan or after it", () => {
    expect(moveEnd(plan(), parts, done, "2027-01-05")).toMatchObject({
      from: "2027-01-05",
      end: "2027-01-08",
    });
    const change = moveEnd(plan(), parts, done, "2027-02-01")!;
    expect(change).toMatchObject({ from: "2027-02-01", end: "2027-02-04" });
    const moved = plan(change);
    const s = planStatus(moved, parts, done, "2027-02-01");
    expect(s.behind).toEqual([]);
    expect(shape(s.days.slice(-4))).toEqual([1, 1, 1, 1]);
    // Again: the pace is still the plan's, not thinned by the days missed.
    expect(moveEnd(moved, parts, done, "2027-03-01")?.end).toBe("2027-03-04");
  });

  it("keeps the pace when some of today's reading is done", () => {
    const two = doneOn(parts, { 0: "2027-01-03", 1: "2027-01-03" });
    const moved = plan(moveEnd(plan(), parts, two, "2027-01-03")!);
    expect(moved.end).toBe("2027-01-08");
    expect(shape(planDays(moved, parts, two))).toEqual([
      0, 0, 1, 1, 1, 1, 1, 1,
    ]);
  });

  it("offers nothing to move when all is read", () => {
    const all: PlanDone = new Map(parts.map((p) => [p.key, "2027-01-01"]));
    expect(moveEnd(plan(), parts, all, "2027-01-03")).toBeNull();
  });

  it("changes the last day, from today on, to one the record can hold", () => {
    const today = "2027-01-03";
    const change = changeEnd(plan(), today, "2027-01-10")!;
    expect(change).toMatchObject({ from: today, end: "2027-01-10" });
    const s = planStatus(plan(change), parts, done, today);
    expect(s.behind).toEqual([]);
    expect(s.days).toHaveLength(10);
    expect(changeEnd(plan(), today, "2027-01-02")).toBeNull();
    expect(changeEnd(plan(), "2026-12-01", "2026-12-31")).toBeNull();
    expect(changeEnd(plan(), today, "")).toBeNull();
    expect(changeEnd(plan(), today, "2027-02-31")).toBeNull();
    const far = addDays(plan().start, PLAN_MAX_DAYS);
    expect(changeEnd(plan(), today, far)).toBeNull();
    const last = plan(changeEnd(plan(), today, lastDay(plan()))!);
    expect(PlanRecord.safeParse(last).success).toBe(true);
  });

  it("picks a paused plan up where it was", () => {
    const at = (paused: string, today: string, p: Partial<PlanRecord> = {}) => {
      const next = {
        ...plan({ ...p, paused }),
        ...resumePlan(plan({ ...p, paused }), parts, done, today),
      };
      expect(PlanRecord.safeParse(next).success).toBe(true);
      expect(next.paused).toBeUndefined();
      return next;
    };
    // four days left before, four after; a second pause adds to the first
    const once = at("2027-01-03", "2027-01-13");
    expect(once).toMatchObject({
      from: "2027-01-13",
      end: "2027-01-16",
      rested: 10,
    });
    expect(shape(planDays(once, parts, done)).slice(-4)).toEqual([1, 1, 1, 1]);
    expect(at("2027-01-14", "2027-01-15", once).rested).toBe(11);
    // the same day, or before it begins: as if never paused
    expect(at("2027-01-03", "2027-01-03")).toMatchObject({ end: plan().end });
    expect(at("2026-12-20", "2026-12-28")).toMatchObject({ end: plan().end });
    // paused once that day's reading was done: the day still counts
    const evening = "2027-01-01";
    expect(at(evening, "2027-01-02")).toMatchObject({ end: plan().end });
    expect(at(evening, "2027-01-02").rested).toBeUndefined();
    expect(at(evening, "2027-01-05")).toMatchObject({
      from: "2027-01-05",
      end: addDays(plan().end, 3),
      rested: 3,
    });
    // paused after its last day: on from today at its own pace
    expect(at("2027-01-20", "2027-02-01")).toMatchObject({
      from: "2027-02-01",
      end: "2027-02-04",
    });
    at("2027-01-03", addDays(plan().start, PLAN_MAX_DAYS - 2));
    at("2027-01-03", addDays(plan().start, PLAN_MAX_DAYS + 5));
  });

  it("never makes a plan its record can't hold", () => {
    const late = addDays(plan().start, PLAN_MAX_DAYS - 2);
    const change = moveEnd(plan(), parts, done, late)!;
    expect(PlanRecord.safeParse(plan(change)).success).toBe(true);
    const over = addDays(plan().start, PLAN_MAX_DAYS);
    expect(moveEnd(plan(), parts, done, over)).toBeNull();
  });
});

describe("the calendar", () => {
  const parts = Array.from({ length: 60 }, (_, i) => ({
    key: `chapter:genesis:${i + 1}`,
    kind: "chapter" as const,
    book: "genesis",
    chapter: i + 1,
    minutes: 4,
  }));
  const zones = ["America/New_York", "Europe/London", "Pacific/Apia"];

  it("keeps every day once over clock changes, in any time zone", () => {
    const tz = process.env.TZ;
    try {
      for (const zone of zones) {
        process.env.TZ = zone;
        // clocks go forward on 14 March (New York) and 28 March (London)
        const days = planDays(
          plan({ start: "2027-03-01", end: "2027-04-29" }),
          parts,
          new Map(),
        );
        expect(new Set(days.map((d) => d.day)).size).toBe(60);
        expect(days[13].day).toBe("2027-03-14");
        expect(shape(days)).toEqual(Array(60).fill(1));
      }
    } finally {
      process.env.TZ = tz;
    }
  });

  it("reads on a leap day", () => {
    const days = planDays(
      plan({ start: "2028-02-01", end: "2028-03-31" }),
      parts,
      new Map(),
    );
    expect(days).toHaveLength(60);
    expect(days[28]).toMatchObject({ day: "2028-02-29" });
    expect(days[28].parts).toHaveLength(1);
  });
});

describe("which plan runs", () => {
  const ids = (s: ProgressState) => [
    runningPlan(s)?.id ?? null,
    pastPlans(s).map((p) => p.id),
  ];
  const T = at("2027-01-01");
  const x = plan({ id: "planxxxxxx", seq: 5, begun: [5, T], at: T });
  const y = plan({ id: "planyyyyyy", seq: 6, begun: [6, T], at: T });

  it("is the one started last, and the others are kept", () => {
    expect(ids(progress({ plans: [x, y] }))).toEqual([y.id, [x.id]]);
    expect(ids(progress({}))).toEqual([null, []]);
  });

  it("is not changed by an edit to an older one, and none comes back", () => {
    const edited = { ...x, seq: 9, closed: "finished" as const };
    expect(ids(progress({ plans: [edited, y] }))[0]).toBe(y.id);
    const over = { ...y, seq: 10, closed: "ended" as const };
    expect(ids(progress({ plans: [x, over] }))).toEqual([null, [y.id, x.id]]);
  });

  it("is agreed by two devices that each started one", () => {
    const a = progress({ plans: [x] });
    const b = progress({ plans: [{ ...y, seq: 5, begun: [5, T] }] });
    expect(ids(mergeProgress(a, b))).toEqual(ids(mergeProgress(b, a)));
    expect(mergeProgress(a, b).plans).toHaveLength(2);
  });

  it("can't be held by a beginning later than its own record", () => {
    const forged = { ...x, begun: [999, T] as [number, number] };
    expect(ids(progress({ plans: [forged, y] }))[0]).toBe(y.id);
  });
});

describe("PlanRecord", () => {
  it("refuses dates that make no plan", () => {
    const ok = (p: Partial<PlanRecord>) =>
      PlanRecord.safeParse(plan(p)).success;
    expect(ok({})).toBe(true);
    expect(ok({ end: "2026-12-31" })).toBe(false);
    expect(ok({ end: "2027-02-30" })).toBe(false);
    expect(ok({ end: "9999-12-31" })).toBe(false);
    expect(ok({ from: "2027-01-07" })).toBe(false);
    expect(ok({ what: [] })).toBe(false);
    expect(ok({ what: ["<script>"] })).toBe(false);
    // a kind of reading from a newer build is kept
    expect(ok({ what: ["trail:exodus"] })).toBe(true);
  });
});
