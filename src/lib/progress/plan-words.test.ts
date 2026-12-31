import { describe, expect, it } from "vitest";
import { addDays, type Day, daysBetween } from "./dates";
import {
  EMPTY_PROGRESS,
  normalize,
  type PlanRecord,
  type ProgressState,
} from "./model";
import type { PathInfo } from "./path";
import {
  countLabel,
  dayWords,
  firstLength,
  goodStart,
  laterLabel,
  openPart,
  partsLabel,
  perDay,
  planLengths,
  planName,
  planToday,
  readLabel,
  startWhat,
  moveLabel,
  nextName,
  soFarLabel,
  spreadLabel,
} from "./plan-words";
import {
  planParts,
  type PlanCatalog,
  type PlanPart,
  resumePlan,
} from "./plans";

const step = (id: string) => ({
  id,
  title: id,
  era: "exodus",
  minutes: 12,
  ideas: [id],
  cards: [],
});
const paths: PathInfo[] = [
  {
    id: "abraham",
    title: "Abraham: father of many",
    summary: "",
    sessions: [step("a1"), step("a2"), step("a3")],
  },
  { id: "moses", title: "Moses", summary: "", sessions: [step("m1")] },
];
const catalog: PlanCatalog = {
  books: [
    { id: "psalms", testament: "OT", chapters: [1, 1, 1] },
    { id: "malachi", testament: "OT", chapters: [3, 3, 3, 3] },
    { id: "matthew", testament: "NT", chapters: Array(12).fill(5) },
    { id: "jude", testament: "NT", chapters: [4] },
  ],
  ideas: [
    { id: "i1", book: "malachi", minutes: 1 },
    { id: "i2", book: "malachi", minutes: 1 },
    { id: "i3", book: "matthew", minutes: 1 },
  ],
  paths,
};
const names = { paths, ideas: { i1: "A messenger" } };
const parts = (...what: string[]) => planParts(what, catalog);
const label = (some: PlanPart[]) => partsLabel(some, names);

describe("a day's reading in words", () => {
  it("names chapters by their runs", () => {
    const mt = parts("book:matthew");
    expect(label(mt.slice(9, 12))).toBe("Matthew 10 to 12");
    expect(label(mt.slice(9, 11))).toBe("Matthew 10 and 11");
    expect(label([mt[1], mt[3], mt[4], mt[5]])).toBe("Matthew 2 and 4 to 6");
    expect(label(parts("book:psalms").slice(0, 1))).toBe("Psalm 1");
    expect(label(parts("book:jude"))).toBe("Jude");
  });
  it("runs from one book into the next", () => {
    const some = [
      ...parts("book:malachi").slice(3),
      ...parts("book:matthew").slice(0, 2),
    ];
    expect(label(some)).toBe("Malachi 4 to Matthew 2");
  });
  it("leaves no gap unsaid across books", () => {
    const [m, one, two] = [
      ...parts("book:malachi").slice(3),
      ...parts("book:matthew").slice(0, 2),
    ];
    expect(label([m, two])).toBe("Malachi 4 and Matthew 2");
    expect(readLabel([m, two], 3, names)).not.toContain(" to ");
    expect(label([m, one])).toBe("Malachi 4 to Matthew 1");
  });
  it("names ideas and steps", () => {
    const ideas = parts("ideas");
    expect(label(ideas.slice(0, 1))).toBe("A messenger");
    expect(label(ideas.slice(0, 2))).toBe("2 key ideas in Malachi");
    expect(label(ideas)).toBe("3 key ideas, Malachi to Matthew");
    const steps = parts("path:abraham", "path:moses");
    expect(label(steps.slice(1, 3))).toBe("Abraham, steps 2 and 3");
    expect(label(steps.slice(2))).toBe("Abraham, step 3 and Moses, step 1");
  });
  it("says what is read of it", () => {
    const mt = parts("book:matthew");
    expect(readLabel(mt.slice(9, 10), 3, names)).toBe("Chapter 10 is read.");
    expect(readLabel(mt.slice(9, 11), 3, names)).toBe(
      "Chapters 10 and 11 are read.",
    );
    expect(readLabel(parts("ideas").slice(0, 1), 3, names)).toBe(
      "1 of 3 key ideas is read.",
    );
  });
  it("opens each kind where it is read", () => {
    expect(openPart(parts("book:psalms")[2], names)).toEqual({
      label: "Read Psalm 3",
      href: "/bible/ps/3",
    });
    expect(openPart(parts("ideas")[0], names).href).toBe(
      "/read/malachi/open/i1",
    );
    expect(openPart(parts("path:abraham")[1], names)).toEqual({
      label: "Go to step 2",
      href: "/path/a2",
    });
  });
  it("counts and names a plan", () => {
    expect(countLabel(1, parts("book:matthew"))).toBe("1 of 12 chapters read");
    expect(countLabel(0, parts("path:moses"))).toBe("0 of 1 step done");
    expect(planName(["testament:nt"], names)).toBe("the New Testament");
    expect(planName(["path:abraham"], names)).toBe("Abraham");
    expect(planName(startWhat("paths", paths), names)).toBe("2 paths");
  });
});

describe("lengths and days", () => {
  it("offers the start's own lengths", () => {
    expect(planLengths("nt", [], paths).map((l) => l.label)).toEqual([
      "1 month",
      "2 months",
      "3 months",
    ]);
    expect(planLengths("paths", [], paths).map((l) => l.days)).toEqual([
      14, 28, 42,
    ]);
  });
  it("offers their own plan easy lengths, none with more days than parts", () => {
    const all = [
      parts("book:matthew"),
      parts("book:jude"),
      parts("path:abraham"),
    ];
    for (const some of all) {
      const lengths = planLengths("own", some, paths);
      expect(lengths.length).toBeGreaterThan(0);
      for (const l of lengths) {
        expect(l.days).toBeLessThanOrEqual(some.length);
        expect(perDay(some, l.days)).toBeLessThanOrEqual(30);
      }
    }
    const mt = all[0];
    expect(firstLength("own", mt, planLengths("own", mt, paths)).label).toBe(
      "4 days",
    );
  });
  it("names the year only when it is far off", () => {
    expect(dayWords("2027-01-26", "2026-12-28")).toBe("26 January");
    expect(dayWords("2027-12-27", "2026-12-28")).toBe("27 December 2027");
  });
  it("takes a start from today to a year ahead", () => {
    expect(goodStart("2027-01-01", "2027-01-01")).toBe(true);
    for (const bad of ["", "2026-12-31", "2029-01-01", "12027-01-01"])
      expect(goodStart(bad, "2027-01-01")).toBe(false);
  });
});

describe("today", () => {
  const start = "2027-01-01";
  const plan = (p: Partial<PlanRecord> = {}): PlanRecord => ({
    id: "plan000001",
    seq: 1,
    what: ["book:matthew"],
    start,
    end: "2027-01-06",
    begun: [1, 1],
    at: 1,
    day: start,
    ...p,
  });
  const read = (days: Array<[number, Day]>): ProgressState =>
    normalize({
      ...EMPTY_PROGRESS,
      chapters: days.map(([chapter, day], i) => ({
        book: "matthew",
        chapter,
        read: true,
        at: Date.parse(`${day}T12:00:00`) + i,
        day,
      })),
    });
  const on = (n: number, progress: ProgressState, p = plan()) =>
    planToday(p, progress, addDays(start, n), catalog)!;

  it("names the day's reading, then tomorrow's", () => {
    const at = on(0, read([[1, start]]));
    expect(at.state).toBe("read");
    expect([at.day, at.days]).toEqual([1, 6]);
    expect(label(at.parts)).toBe("Matthew 1 and 2");
    expect(label(at.read)).toBe("Matthew 1");
    expect(at.minutesToGo).toBe(5);
    expect(laterLabel(at.later!, start, names)).toBe(
      "Tomorrow, Matthew 3 and 4",
    );
    const done = on(
      0,
      read([
        [1, start],
        [2, start],
      ]),
    );
    expect(done.state).toBe("done");
    expect(label([done.next!])).toBe("Matthew 3");
  });
  it("never owes the days missed: today follows on from the last read", () => {
    const at = on(
      2,
      read([
        [1, start],
        [2, start],
      ]),
    );
    expect(at.state).toBe("read");
    expect(label(at.parts.slice(0, 1))).toBe("Matthew 3");
    expect(at.days).toBe(6);
  });
  it("keeps the same reading for the day as it is read", () => {
    const day = addDays(start, 3);
    const after = on(3, read([[1, day]]));
    // away until today: asked first, and the same reading once spread out
    const asked = on(3, read([]));
    expect(asked.state).toBe("back");
    const before = on(3, read([]), plan({ ...asked.back!.spread!.change }));
    expect(label(after.parts)).toBe(label(before.parts));
    // caught up whole, it is done: tomorrow's is not brought on today
    const n = before.parts.length;
    const all = on(
      3,
      read(Array.from({ length: n }, (_, i): [number, Day] => [i + 1, day])),
    );
    expect(all.state).toBe("done");
    expect(label(all.parts)).toBe(label(before.parts));
    const two = (state: ProgressState) => on(1, state);
    expect(label(two(read([])).parts)).toBe("Matthew 1 and 2");
    const next = addDays(start, 1);
    expect(
      two(
        read([
          [1, next],
          [2, next],
        ]),
      ).state,
    ).toBe("done");
  });
  it("goes on past its last day at its own pace", () => {
    const two = read([
      [1, start],
      [2, start],
    ]);
    const { back } = on(9, two);
    expect(back!.spread).toBeNull();
    expect(moveLabel(back!, addDays(start, 9))).toBe(
      "Finish on 14 January. Still about 10 minutes a day.",
    );
    const at = on(9, two, plan({ ...back!.move.change }));
    expect(at.state).toBe("read");
    expect(label(at.parts)).toBe("Matthew 3 and 4");
    expect(at.days).toBeGreaterThan(at.day);
  });
  it("knows before it starts, a day of rest, and the end", () => {
    expect(on(-2, read([])).state).toBe("before");
    expect(label(on(-2, read([])).parts)).toBe("Matthew 1 and 2");
    // twelve chapters over twenty-four days: one every other day
    const slow = on(1, read([[1, start]]), plan({ end: "2027-01-24" }));
    expect(slow.state).toBe("rest");
    expect(label([slow.next!])).toBe("Matthew 2");
    const all = Array.from({ length: 12 }, (_, i): [number, Day] => [
      i + 1,
      start,
    ]);
    expect(on(0, read(all))).toMatchObject({ state: "finished", whole: true });
    // a path only a newer build has is still to be read there
    const newer = plan({ what: ["testament:nt", "path:not-here-yet"] });
    expect(on(0, read(all), newer).whole).toBe(false);
  });
  it("welcomes back after days away, with two ways on that come true", () => {
    // a chapter a day for twelve days
    const long = plan({ end: "2027-01-12" });
    const four = read([
      [1, start],
      [2, addDays(start, 1)],
    ]);
    const day = addDays(start, 6);
    const at = on(6, four, long);
    expect(at.state).toBe("back");
    const { spread, move, pace } = at.back!;
    expect(pace).toBe(5);
    expect(spreadLabel(spread!, pace, day)).toBe(
      "Spread what is left to 12 January. About 8 minutes a day, three more than before.",
    );
    expect(moveLabel(at.back!, day)).toBe(
      "Finish on 16 January instead. Still about 5 minutes a day.",
    );
    for (const way of [spread!, move]) {
      const then = on(6, four, { ...long, ...way.change });
      expect(then.state).toBe("read");
      expect(then.end).toBe(way.end);
      expect(label(then.parts.slice(0, 1))).toBe("Matthew 3");
      expect(perDay(then.left, daysBetween(day, then.end) + 1)).toBe(way.each);
    }
    // read on without choosing: spread out, and not asked again
    const on3 = read([
      [1, start],
      [2, addDays(start, 1)],
      [3, day],
    ]);
    expect(on(6, on3, long).back).toBeNull();
    // one day missed is nothing to ask about
    expect(on(3, four, long).state).toBe("read");
  });
  it("asks nothing while paused, and counts no day of it after", () => {
    const four = read([
      [1, start],
      [2, start],
    ]);
    const paused = plan({ paused: addDays(start, 1) });
    const at = on(40, four, paused);
    expect(at.state).toBe("paused");
    expect(at.back).toBeNull();
    const change = resumePlan(paused, at.all, at.done, addDays(start, 40));
    const then = on(40, four, { ...paused, ...change });
    expect(then).toMatchObject({ state: "read", day: 2, days: 6 });
    expect(label(then.parts)).toBe("Matthew 3 and 4");
    const all = Array.from({ length: 12 }, (_, i): [number, Day] => [
      i + 1,
      start,
    ]);
    expect(on(3, read(all), paused).state).toBe("finished");
  });
  it("says what is read and what is next", () => {
    const { all } = on(0, read([]));
    const say = (n: number) => soFarLabel(all.slice(0, n), all, names);
    expect(say(0)).toBe("");
    expect(say(3)).toBe("You have read Matthew 1 to 3.");
    // too scattered to name: counted
    expect(
      soFarLabel(
        Array.from({ length: 20 }, (_, i) => ({
          ...all[0],
          chapter: i * 2 + 1,
        })) as typeof all,
        all,
        names,
      ),
    ).toBe("You have read 20 of 12 chapters.");
    expect(nextName(all[3], names)).toBe("Matthew 4");
  });
  it("is nothing when the content holds none of it", () => {
    expect(
      planToday(plan({ what: ["book:tobit"] }), read([]), start, catalog),
    ).toBeNull();
  });
});
