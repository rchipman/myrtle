import { describe, expect, it } from "vitest";
import { addDays, daysBetween, weekStart } from "./dates";
import { EMPTY_PROGRESS, type AnswerRecord, type ProgressState } from "./model";
import {
  XP,
  activeDays,
  awardProgress,
  bibleBookProgress,
  booksReflectedOn,
  REFLECT_WORDS,
  REFLECT_WORDS_ALL,
  bookProgress,
  bookReflectionKey,
  guidedKey,
  parseReflectionKey,
  chaptersRead,
  diveProgress,
  dueQuestionKeys,
  dueReviewsFor,
  isEarned,
  markCounts,
  pendingCelebrations,
  quizScore,
  reachedKeys,
  reviewLog,
  stationFor,
  steadyWeeks,
  streaks,
  summarize,
  xpBreakdown,
  type Catalog,
} from "./rules";

const T0 = Date.UTC(2026, 11, 1, 12); // a Tuesday
const DAY_MS = 86_400_000;

const catalog: Catalog = {
  books: [
    {
      id: "ruth",
      title: "Ruth",
      ideas: ["loyal", "glean"],
      questions: [
        { quiz: "loyal-quiz", q: "q1" },
        { quiz: "loyal-quiz", q: "q2" },
      ],
    },
  ],
};

function state(over: Partial<ProgressState> = {}): ProgressState {
  return { ...EMPTY_PROGRESS, ...over };
}
const read = (idea: string, day: string, at = T0) => ({
  idea,
  book: "ruth",
  day,
  at,
});
let clock = T0;
function ans(
  q: string,
  correct: boolean,
  day: string,
  quiz = "loyal-quiz",
): AnswerRecord {
  clock += 1000;
  return {
    quiz,
    q,
    book: "ruth",
    idea: "loyal",
    choice: correct ? 0 : 1,
    correct,
    at: clock,
    day,
  };
}

describe("dates", () => {
  it("does day arithmetic across months and years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2024-03-01", -1)).toBe("2024-02-29");
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
  });
  it("finds the Monday a week starts on", () => {
    expect(weekStart("2026-12-01")).toBe("2026-11-30");
    expect(weekStart("2026-11-30")).toBe("2026-11-30");
    expect(weekStart("2026-12-06")).toBe("2026-11-30");
  });
});

describe("XP", () => {
  it("credits the first read of each idea once, however often it's reread", () => {
    const s = state({
      reads: [
        read("loyal", "2026-12-01"),
        read("loyal", "2026-12-02"),
        read("glean", "2026-12-02"),
      ],
    });
    const x = xpBreakdown(s, catalog);
    expect(x.reads).toBe(2 * XP.read);
    expect(x.days).toBe(2 * XP.activeDay);
    expect(x.books).toBe(XP.bookComplete);
    expect(x.total).toBe(x.reads + x.days + x.books);
  });
  it("gives quiz XP only for questions right on the first try", () => {
    const s = state({
      answers: [
        ans("q1", true, "2026-12-01"),
        ans("q1", true, "2026-12-01"),
        ans("q2", false, "2026-12-01"),
        ans("q2", true, "2026-12-01"),
      ],
    });
    expect(xpBreakdown(s, catalog).quizzes).toBe(XP.firstTry);
  });
  it("gives review XP for right answers to due questions only", () => {
    const s = state({
      answers: [
        ans("q1", false, "2026-12-01"),
        ans("q1", true, "2026-12-01"), // not due yet
        ans("q1", true, "2026-12-02"), // due: box 1 -> 2
        ans("q1", true, "2026-12-03"), // not due (box 2 waits 3 days)
      ],
    });
    expect(xpBreakdown(s, catalog).reviews).toBe(XP.review);
  });
});

describe("notes, highlights and saves", () => {
  const m = (id: string, over: object = {}) => ({
    id,
    book: "ruth",
    chapter: 1,
    from: 1,
    to: 1,
    at: T0,
    day: "2026-12-01",
    ...over,
  });
  const s = state({
    marks: [
      m("a", { note: "Where you go" }),
      m("a", { note: "Where you go, I will go" }), // an edit: still one note
      m("b", { tone: "gilt" }),
      m("c", { tone: "sage", note: "both" }),
      m("d"),
      m("e", { gone: true }),
      m("f", { note: "  " }),
    ],
  });
  it("counts each kind by mark, a blank note as a save", () => {
    expect(markCounts(s)).toEqual({ note: 2, highlight: 2, saved: 2 });
  });
  it("gives XP for the first of each kind only", () => {
    expect(xpBreakdown(s, catalog).marks).toBe(3 * XP.firstMark);
    const one = state({
      marks: [m("a", { note: "x" }), m("b", { note: "y" })],
    });
    expect(xpBreakdown(one, catalog).marks).toBe(XP.firstMark);
  });
  it("earns a marks badge at its count", () => {
    const facts = { marks: markCounts(s) } as Parameters<typeof isEarned>[1];
    expect(isEarned({ type: "marks", kind: "note", count: 2 }, facts)).toBe(
      true,
    );
    expect(isEarned({ type: "marks", kind: "note", count: 10 }, facts)).toBe(
      false,
    );
    expect(
      awardProgress({ type: "marks", kind: "saved", count: 10 }, facts),
    ).toEqual({ have: 2, need: 10 });
  });
});

describe("stations", () => {
  const stations = [
    { id: "eden", xp: 0 },
    { id: "ur", xp: 40 },
    { id: "canaan", xp: 100 },
  ];
  it("places the reader at the furthest station reached", () => {
    expect(stationFor(0, stations)?.current.id).toBe("eden");
    expect(stationFor(39, stations)?.current.id).toBe("eden");
    const p = stationFor(70, stations)!;
    expect(p.current.id).toBe("ur");
    expect(p.next?.id).toBe("canaan");
    expect(p.toNext).toBe(30);
    expect(p.along).toBe(50);
    const end = stationFor(500, stations)!;
    expect(end.current.id).toBe("canaan");
    expect(end.next).toBeNull();
    expect(end.along).toBe(100);
  });
  it("celebrates each station after the first once", () => {
    const summary = { station: stationFor(120, stations), earned: [] };
    expect(pendingCelebrations(summary, stations, {}).stations).toEqual([
      "ur",
      "canaan",
    ]);
    expect(
      pendingCelebrations(summary, stations, { "station:ur": 1 }).stations,
    ).toEqual(["canaan"]);
  });
  it("celebrates new cards and passed milestone reviews once", () => {
    const summary = {
      station: stationFor(0, stations),
      earned: [],
      cards: [{ idea: "loyal" }, { idea: "redeemer" }],
      passed: ["station:ur"],
    };
    const p = pendingCelebrations(summary, stations, { "card:loyal": 1 });
    expect(p.cards).toEqual(["redeemer"]);
    expect(p.milestones).toEqual(["station:ur"]);
    expect(
      pendingCelebrations(summary, stations, { "milestone:station:ur": 1 })
        .milestones,
    ).toEqual([]);
  });
  it("marks an import's finished decks as reached, and leaves gold to come", () => {
    const keys = reachedKeys(
      {
        station: null,
        earned: [],
        deckLevels: new Map([
          ["ruth", "gold"],
          ["jonah", "bronze"],
        ]),
      },
      stations,
    );
    expect(keys).toEqual(["deck:ruth:open", "deck:ruth", "deck:jonah:open"]);
  });

  it("marks cards and passed reviews as reached, so an import is quiet", () => {
    const summary = {
      station: stationFor(50, stations),
      earned: [{ id: "seven-days" }],
      cards: [{ idea: "loyal" }],
      passed: ["cards:10"],
    };
    const keys = reachedKeys(summary, stations);
    expect(keys).toEqual([
      "station:eden",
      "station:ur",
      "award:seven-days",
      "card:loyal",
      "milestone:cards:10",
      "note:saving",
      "note:mode-and-name",
    ]);
    const seen = Object.fromEntries(keys.map((k) => [k, 1]));
    const p = pendingCelebrations(summary, stations, seen);
    expect([...p.stations, ...p.awards, ...p.cards, ...p.milestones]).toEqual(
      [],
    );
    expect(p.saving).toBe(false);
    expect(p.choice).toBe(false);
  });
});

describe("streaks", () => {
  it("counts the current streak through today or yesterday", () => {
    const days = ["2026-12-01", "2026-12-02", "2026-12-03"];
    expect(streaks(days, "2026-12-03")).toEqual({ current: 3, longest: 3 });
    expect(streaks(days, "2026-12-04")).toEqual({ current: 3, longest: 3 });
    expect(streaks(days, "2026-12-05")).toEqual({ current: 0, longest: 3 });
  });
  it("keeps the longest run after a break", () => {
    const days = ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-10"];
    expect(streaks(days, "2026-11-10")).toEqual({ current: 1, longest: 3 });
  });
  it("counts answers as activity as well as reads", () => {
    const s = state({
      reads: [read("loyal", "2026-12-01")],
      answers: [ans("q1", true, "2026-12-02")],
    });
    expect(activeDays(s)).toEqual(["2026-12-01", "2026-12-02"]);
  });
  it("finds consecutive steady weeks", () => {
    const reads = [];
    // 4 weeks starting Monday 2026-11-02, reading Mon/Wed/Fri.
    for (let w = 0; w < 4; w++)
      for (const d of [0, 2, 4])
        reads.push(read(`i${w}${d}`, addDays("2026-11-02", w * 7 + d)));
    expect(steadyWeeks(state({ reads }), 3)).toBe(4);
    // Drop one day from week 3: the run breaks into 2 + 1.
    const gap = reads.filter((r) => r.day !== addDays("2026-11-02", 16));
    expect(steadyWeeks(state({ reads: gap }), 3)).toBe(2);
  });
});

describe("spaced review", () => {
  it("schedules a missed question for tomorrow", () => {
    const s = state({ answers: [ans("q1", false, "2026-12-01")] });
    expect(dueReviewsFor(s, "2026-12-01")).toEqual([]);
    const due = dueReviewsFor(s, "2026-12-02");
    expect(due).toHaveLength(1);
    expect(due[0]).toMatchObject({ q: "q1", box: 1, due: "2026-12-02" });
  });
  it("moves up a box on each on-time right answer and graduates after box 4", () => {
    const days = ["2026-12-01"];
    const answers = [ans("q1", false, days[0])];
    let day = days[0];
    for (const gap of [1, 3, 7]) {
      day = addDays(day, gap);
      answers.push(ans("q1", true, day));
    }
    let log = reviewLog(answers);
    expect(log.cards.get("loyal-quiz/q1")).toMatchObject({
      box: 4,
      due: addDays(day, 21),
    });
    answers.push(ans("q1", true, addDays(day, 21)));
    log = reviewLog(answers);
    expect(log.cards.size).toBe(0);
    expect(log.correctReviews).toBe(4);
    expect(log.onTime).toBe(4);
  });
  it("sends a missed review back to box 1", () => {
    const answers = [
      ans("q1", false, "2026-12-01"),
      ans("q1", true, "2026-12-02"),
      ans("q1", false, "2026-12-05"),
    ];
    expect(reviewLog(answers).cards.get("loyal-quiz/q1")).toMatchObject({
      box: 1,
      due: "2026-12-06",
    });
  });
  it("counts late reviews, but not as on time", () => {
    const answers = [
      ans("q1", false, "2026-12-01"),
      ans("q1", true, "2026-12-10"),
    ];
    const log = reviewLog(answers);
    expect(log.correctReviews).toBe(1);
    expect(log.onTime).toBe(0);
  });
  it("names only the due questions a page can show, so a stop with none drops its Review step", () => {
    const s = state({ answers: [ans("q1", false, "2026-12-01")] });
    expect(dueQuestionKeys(s, "2026-12-02", ["loyal-quiz/q1"])).toEqual([
      "loyal-quiz/q1",
    ]);
    expect(dueQuestionKeys(s, "2026-12-02", ["other/q9"])).toEqual([]);
    expect(dueQuestionKeys(s, "2026-12-01", ["loyal-quiz/q1"])).toEqual([]);
  });
  it("never schedules a question answered right the first time", () => {
    const s = state({ answers: [ans("q1", true, "2026-12-01")] });
    expect(dueReviewsFor(s, "2027-01-01")).toEqual([]);
  });
});

describe("scores, books and awards", () => {
  it("scores a quiz from the latest answer to each question", () => {
    const s = state({
      answers: [
        ans("q1", false, "2026-12-01"),
        ans("q1", true, "2026-12-01"),
        ans("q2", false, "2026-12-01"),
      ],
    });
    expect(quizScore(s, "loyal-quiz", ["q1", "q2", "q3"])).toEqual({
      answered: 2,
      correct: 1,
      total: 3,
    });
  });
  it("reports per-book reading and mastery", () => {
    const s = state({
      reads: [read("loyal", "2026-12-01")],
      answers: [ans("q1", true, "2026-12-01")],
    });
    expect(bookProgress(s, catalog)[0]).toMatchObject({
      ideasRead: 1,
      ideasTotal: 2,
      percent: 50,
      complete: false,
      mastered: 1,
      mastery: 50,
    });
  });
  it("earns awards from the derived facts", () => {
    const reads = Array.from({ length: 7 }, (_, i) =>
      read("loyal", addDays("2026-11-01", i), T0 + i * DAY_MS),
    );
    const s = state({ reads: [...reads, read("glean", "2026-11-07")] });
    const awards = [
      { id: "seven", rule: { type: "streak", days: 7 } as const },
      { id: "thirty", rule: { type: "streak", days: 30 } as const },
      {
        id: "ruth-done",
        rule: { type: "book-complete", book: "ruth" } as const,
      },
      {
        id: "faithful",
        rule: { type: "faithful-reviewer", reviews: 10 } as const,
      },
    ];
    const sum = summarize(
      s,
      catalog,
      [{ id: "eden", xp: 0 }],
      awards,
      "2026-11-20",
    );
    expect(sum.earned.map((a) => a.id)).toEqual(["seven", "ruth-done"]);
    expect(sum.streak).toEqual({ current: 0, longest: 7 });
    expect(
      isEarned({ type: "steady-reader", weeks: 1, daysPerWeek: 3 }, sum.facts),
    ).toBe(true);
  });
});

describe("bookmarks", () => {
  const mark = (book: string, chapter: number, read = true, at = T0) => ({
    book,
    chapter,
    read,
    at,
    day: "2026-12-01",
  });
  const note = (session: string, text: string) => ({
    session,
    text,
    at: T0,
    day: "2026-12-01",
  });
  const ruth = {
    id: "ruth-read",
    rule: { type: "bible-book", book: "ruth" } as const,
  };
  const ruthArc = {
    id: "ruth-1-2",
    rule: { type: "bible-arc", book: "ruth", from: 1, to: 2 } as const,
  };
  const jude = {
    id: "jude-read",
    rule: { type: "bible-book", book: "jude" } as const,
  };
  const allRuth = [1, 2, 3, 4].map((c) => mark("ruth", c));
  const earned = (over: Partial<ProgressState>, awards = [ruth, ruthArc]) =>
    summarize(state(over), catalog, [], awards, "2026-12-01").earned.map(
      (a) => a.id,
    );

  it("covers all 66 books, unmarking a chapter takes it back", () => {
    const s = state({
      chapters: [
        mark("ruth", 1),
        mark("ruth", 2),
        mark("ruth", 1, false, T0 + 1),
      ],
    });
    expect(chaptersRead(s).get("ruth")).toEqual(new Set([2]));
    const all = bibleBookProgress(s);
    expect(all).toHaveLength(66);
    expect(all.find((b) => b.id === "song-of-songs")?.chaptersTotal).toBe(8);
    expect(all.find((b) => b.id === "ruth")).toMatchObject({
      chaptersRead: 1,
      chaptersTotal: 4,
      have: 1,
      need: 4,
      complete: false,
    });
  });

  it("needs every chapter, not a reflection, key ideas or quizzes", () => {
    const done = {
      chapters: allRuth,
      reflections: [note(bookReflectionKey("ruth"), "Loyalty that costs.")],
    };
    expect(earned(done, [ruth])).toEqual(["ruth-read"]);
    expect(earned({ ...done, chapters: allRuth.slice(1) }, [ruth])).toEqual([]);
    // Reflections are optional (Rob, 2026-12-13)
    expect(earned({ ...done, reflections: [] }, [ruth])).toEqual(["ruth-read"]);
    const s = summarize(
      state({ chapters: [mark("jude", 1)] }),
      catalog,
      [],
      [jude],
      "2026-12-01",
    );
    expect(awardProgress(jude.rule, s.facts)).toMatchObject({
      have: 1,
      need: 1,
    });
  });

  it("stamps a fully quizzed book from reading alone, in either mode", () => {
    // Ruth with a quiz on every chapter: a tested book, for Scholars
    const quizzed: Catalog = {
      books: [
        {
          ...catalog.books[0],
          chapters: [1, 2, 3, 4].map((chapter) => ({
            chapter,
            quiz: `ruth-${chapter}`,
            questions: ["a", "b"],
          })),
        },
      ],
    };
    const done = {
      chapters: allRuth,
      reflections: [note(bookReflectionKey("ruth"), "Loyalty that costs.")],
    };
    const got = (over: Partial<ProgressState>) =>
      summarize(state(over), quizzed, [], [ruth], "2026-12-01").earned.map(
        (a) => a.id,
      );
    expect(got(done)).toEqual(["ruth-read"]);
    expect(got({ ...done, mode: { mode: "scholar", at: T0 } })).toEqual([
      "ruth-read",
    ]);
    // No quiz answered: a stamp, no seal tier
    const s = summarize(state(done), quizzed, [], [ruth], "2026-12-01");
    expect(s.facts.bookTests?.get("ruth")?.tier ?? null).toBeNull();
    expect(got({ ...done, reflections: [] })).toEqual(["ruth-read"]);
  });

  it("earns an arc from its own chapters alone", () => {
    expect(earned({ chapters: allRuth.slice(0, 1) })).toEqual([]);
    expect(earned({ chapters: allRuth.slice(0, 2) })).toEqual(["ruth-1-2"]);
    const s = summarize(
      state({ chapters: [mark("ruth", 2), mark("ruth", 3)] }),
      catalog,
      [],
      [ruthArc],
      "2026-12-01",
    );
    expect(awardProgress(ruthArc.rule, s.facts)).toEqual({ have: 1, need: 2 });
  });

  it("gives chapter XP once for a chapter heard or read through, not a tap", () => {
    const heard = { ...mark("ruth", 1), how: ["listened" as const] };
    const both = {
      ...mark("ruth", 1),
      how: ["listened" as const, "read" as const],
    };
    const s = state({ chapters: [heard, both, mark("ruth", 2)] });
    expect(xpBreakdown(s, catalog).chapters).toBe(XP.chapter);
  });

  it("counts a marked chapter as an active day, and gives no XP for it", () => {
    const s = state({ chapters: [mark("ruth", 1)] });
    expect(activeDays(s)).toEqual(["2026-12-01"]);
    expect(activeDays(state({ chapters: [mark("ruth", 1, false)] }))).toEqual(
      [],
    );
    expect(xpBreakdown(s, catalog).total).toBe(XP.activeDay);
  });
});

describe("deep dives", () => {
  const withDive: Catalog = {
    ...catalog,
    dives: [
      { id: "abraham", quiz: "deep-dive-abraham", questions: ["a", "b", "c"] },
    ],
  };
  const dive = (q: string, correct: boolean, day = "2026-12-01") => ({
    ...ans(q, correct, day, "deep-dive-abraham"),
    book: undefined,
    idea: undefined,
    dive: "abraham",
  });
  const award = {
    id: "deep-dive-abraham",
    rule: { type: "deep-dive-complete", dive: "abraham" } as const,
  };

  it("counts a dive complete only when every question's latest answer is right", () => {
    const partial = state({ answers: [dive("a", true), dive("b", false)] });
    expect(diveProgress(partial, withDive)).toEqual([
      { id: "abraham", right: 1, answered: 2, total: 3, complete: false },
    ]);
    // a miss answered again counts once it is right
    const fixed = state({
      answers: [
        dive("a", true),
        dive("b", false),
        dive("b", true, "2026-12-02"),
        dive("c", true),
      ],
    });
    expect(diveProgress(fixed, withDive)[0].complete).toBe(true);
    // and a later miss takes it away again until it is put right
    const slipped = state({
      answers: [...fixed.answers, dive("c", false, "2026-12-03")],
    });
    expect(diveProgress(slipped, withDive)[0].complete).toBe(false);
  });

  it("earns the dive's award and its XP once complete", () => {
    const done = state({
      answers: [dive("a", true), dive("b", true), dive("c", true)],
    });
    const sum = summarize(done, withDive, [], [award], "2026-12-01");
    expect(sum.earned.map((a) => a.id)).toEqual(["deep-dive-abraham"]);
    expect(xpBreakdown(done, withDive).dives).toBe(XP.deepDive);

    const half = state({ answers: [dive("a", true)] });
    const s2 = summarize(half, withDive, [], [award], "2026-12-01");
    expect(s2.earned).toEqual([]);
    expect(awardProgress(award.rule, s2.facts)).toMatchObject({
      have: 1,
      need: 3,
    });
    expect(xpBreakdown(half, withDive).dives).toBe(0);
  });

  it("does not count a dive the catalog no longer has", () => {
    const done = state({
      answers: [dive("a", true), dive("b", true), dive("c", true)],
    });
    expect(xpBreakdown(done, catalog).dives).toBe(0);
    expect(summarize(done, catalog, [], [award], "2026-12-01").earned).toEqual(
      [],
    );
  });
});

describe("path awards", () => {
  const withPath: Catalog = {
    books: [
      {
        ...catalog.books[0],
        cards: [{ idea: "loyal", quiz: "loyal-quiz", questions: ["q1", "q2"] }],
      },
    ],
    paths: [
      {
        id: "pilot",
        sessions: [
          { ideas: ["loyal"], cards: ["loyal"] },
          { ideas: ["glean"], cards: [] },
        ],
      },
    ],
  };
  const award = {
    id: "pilot-walked",
    rule: { type: "path-complete", path: "pilot" } as const,
  };

  it("is earned when every session is read and its cards collected", () => {
    const readOnly = state({
      // Done inside the path's sessions: the book's own pages don't count.
      reads: [read("loyal", "2026-12-01"), read("glean", "2026-12-01")].map(
        (r) => ({ ...r, session: "s" }),
      ),
    });
    const s1 = summarize(readOnly, withPath, [], [award], "2026-12-01");
    expect(s1.earned).toEqual([]);
    expect(awardProgress(award.rule, s1.facts)).toEqual({
      have: 1,
      need: 2,
    });
    const done = state({
      ...readOnly,
      answers: [
        ans("q1", true, "2026-12-01"),
        ans("q2", true, "2026-12-01"),
      ].map((x) => ({ ...x, session: "s" })),
    });
    const s2 = summarize(done, withPath, [], [award], "2026-12-01");
    expect(s2.earned.map((a) => a.id)).toEqual(["pilot-walked"]);
  });
});

describe("Explorer plus: a reflection of some length", () => {
  const say = (session: string, n: number) => ({
    session,
    text: Array.from({ length: n }, (_, i) => `word${i}`).join(" "),
    at: T0,
    day: "2026-12-01",
  });
  it("counts the book's or any arc's answer, once it is long enough", () => {
    const short = state({
      reflections: [say("book-genesis", REFLECT_WORDS - 1)],
    });
    expect(booksReflectedOn(short).has("genesis")).toBe(false);
    const arc = state({
      reflections: [say("book-1-samuel-16", REFLECT_WORDS)],
    });
    expect([...booksReflectedOn(arc)]).toEqual(["1-samuel"]);
    const shortEach = Array.from({ length: 5 }, (_, i) =>
      say(`book-ruth-${i + 1}`, 15),
    );
    expect(
      booksReflectedOn(state({ reflections: shortEach })).has("ruth"),
    ).toBe(15 * 5 >= REFLECT_WORDS_ALL);
    expect(
      booksReflectedOn(state({ reflections: shortEach.slice(0, 4) })).has(
        "ruth",
      ),
    ).toBe(false);
    const book = state({ reflections: [say("book-ruth", 40)] });
    expect(
      bibleBookProgress(book).find((b) => b.id === "ruth")?.reflected,
    ).toBe(true);
  });
  it("counts guided answers, and an answer given again only once", () => {
    const guided = Array.from({ length: 5 }, (_, i) =>
      say(guidedKey("book-ruth-2", i + 1), 15),
    );
    expect(booksReflectedOn(state({ reflections: guided })).has("ruth")).toBe(
      true,
    );
    const again = [0, 1, 2, 3].map((d) => ({
      ...say("book-ruth-q1", 19),
      at: T0 + d,
      day: `2026-12-0${d + 1}`,
    }));
    expect(booksReflectedOn(state({ reflections: again })).has("ruth")).toBe(
      false,
    );
    expect(parseReflectionKey("book-1-samuel-16-q3")).toEqual({
      book: "1-samuel",
      from: 16,
      q: 3,
    });
    expect(parseReflectionKey("book-ruth")).toEqual({
      book: "ruth",
      from: undefined,
      q: undefined,
    });
  });
});
