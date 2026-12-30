import { describe, expect, it } from "vitest";
import { localDay } from "./dates";
import {
  EMPTY_PROGRESS,
  parseImportFile,
  parseStored,
  type AnswerRecord,
  type MilestoneRecord,
  type ProgressState,
} from "./model";
import { buildReview, sittingResult, type CardFace } from "./milestone-review";
import {
  cardStandings,
  collectedCards,
  gatedStationIndex,
  isPassed,
  journeySummary,
  pendingMilestones,
} from "./milestones";
import { XP, stationFor, xpBreakdown, type Catalog } from "./rules";

const T0 = Date.UTC(2026, 11, 1, 12);
const MIN = 60_000;
const ideas = Array.from({ length: 12 }, (_, i) => `idea-${i + 1}`);

/** One book, 12 ideas, each with a one-question quiz (idea-1 has two). */
const catalog: Catalog = {
  books: [
    {
      id: "genesis",
      title: "Genesis",
      ideas,
      questions: ideas.flatMap((i) =>
        i === "idea-1"
          ? [
              { quiz: `${i}-quiz`, q: "q1" },
              { quiz: `${i}-quiz`, q: "q2" },
            ]
          : [{ quiz: `${i}-quiz`, q: "q1" }],
      ),
      cards: ideas.map((i) => ({
        idea: i,
        quiz: `${i}-quiz`,
        questions: i === "idea-1" ? ["q1", "q2"] : ["q1"],
      })),
    },
  ],
};
const stations = [
  { id: "eden", xp: 0 },
  { id: "ur", xp: 20 },
  { id: "haran", xp: 60 },
  { id: "canaan", xp: 10_000 },
];

const answer = (
  idea: string,
  q: string,
  correct: boolean,
  at: number,
): AnswerRecord => ({
  quiz: `${idea}-quiz`,
  q,
  book: "genesis",
  idea,
  choice: correct ? 0 : 1,
  correct,
  at,
  day: localDay(at),
});
const sitting = (
  milestone: string,
  right: number,
  total: number,
  at: number,
  shown: string[] = [],
  missed: string[] = [],
): MilestoneRecord => ({
  milestone,
  right,
  total,
  shown,
  missed,
  at,
  day: localDay(at),
});
const state = (over: Partial<ProgressState>): ProgressState => ({
  ...EMPTY_PROGRESS,
  ...over,
});
/** Collects the first n cards, one minute apart, all right first time. */
const collectN = (n: number, from = T0): AnswerRecord[] =>
  ideas
    .slice(0, n)
    .flatMap((i, k) =>
      i === "idea-1"
        ? [
            answer(i, "q1", true, from + k * MIN),
            answer(i, "q2", true, from + k * MIN),
          ]
        : [answer(i, "q1", true, from + k * MIN)],
    );

describe("collecting cards", () => {
  it("collects a card once every question in its quiz is right", () => {
    const s = state({ answers: [answer("idea-1", "q1", true, T0)] });
    expect(collectedCards(s, catalog)).toEqual([]);
    const s2 = state({
      answers: [...s.answers, answer("idea-1", "q2", true, T0 + MIN)],
    });
    expect(collectedCards(s2, catalog)).toEqual([
      { idea: "idea-1", book: "genesis", at: T0 + MIN },
    ]);
  });

  it("a miss can be put right later", () => {
    const s = state({
      answers: [
        answer("idea-2", "q1", false, T0),
        answer("idea-2", "q1", true, T0 + 86_400_000),
      ],
    });
    expect(collectedCards(s, catalog).map((c) => c.idea)).toEqual(["idea-2"]);
  });

  it("never takes a card away after a later miss", () => {
    const s = state({
      answers: [
        answer("idea-2", "q1", true, T0),
        answer("idea-2", "q1", false, T0 + MIN),
      ],
    });
    expect(collectedCards(s, catalog)).toHaveLength(1);
  });

  it("collects a Beyond era's cards too, but gives the era no bookmark", () => {
    const withEra: Catalog = {
      ...catalog,
      eras: [
        {
          id: "greek-and-the-nt",
          title: "Greek and the New Testament",
          ideas: ["in-greek"],
          questions: [{ quiz: "in-greek-quiz", q: "q1" }],
          cards: [
            { idea: "in-greek", quiz: "in-greek-quiz", questions: ["q1"] },
          ],
        },
      ],
    };
    const s = state({
      answers: [
        { ...answer("in-greek", "q1", true, T0), book: "greek-and-the-nt" },
      ],
    });
    expect(collectedCards(s, withEra)).toEqual([
      { idea: "in-greek", book: "greek-and-the-nt", at: T0 },
    ]);
    expect(
      pendingMilestones(s, withEra, stations).map((m) => m.id),
    ).not.toContain("book:greek-and-the-nt");
  });
});

describe("cards earned by reading", () => {
  const take = (idea: string, at: number) => ({ idea, at, day: localDay(at) });

  it("a card earned by reading is collected, marked as not yet answered", () => {
    const s = state({ takes: [take("idea-2", T0)] });
    expect(collectedCards(s, catalog)).toEqual([
      { idea: "idea-2", book: "genesis", at: T0, explorer: true },
    ]);
  });

  it("answering every question later makes it an answered card, kept from the day it was read", () => {
    const s = state({
      takes: [take("idea-1", T0)],
      answers: [
        answer("idea-1", "q1", true, T0 + MIN),
        answer("idea-1", "q2", true, T0 + 2 * MIN),
      ],
    });
    expect(collectedCards(s, catalog)).toEqual([
      { idea: "idea-1", book: "genesis", at: T0 },
    ]);
  });

  it("a half-answered one stays earned by reading", () => {
    const s = state({
      takes: [take("idea-1", T0)],
      answers: [answer("idea-1", "q1", true, T0 + MIN)],
    });
    expect(collectedCards(s, catalog)[0].explorer).toBe(true);
  });

  it("a take for an idea without a card is ignored", () => {
    const s = state({ takes: [take("nothing-here", T0)] });
    expect(collectedCards(s, catalog)).toEqual([]);
  });

  it("cards come out in the order they were won, by reading or answering", () => {
    const s = state({
      takes: [take("idea-3", T0 + 5 * MIN)],
      answers: [answer("idea-2", "q1", true, T0)],
    });
    expect(collectedCards(s, catalog).map((c) => c.idea)).toEqual([
      "idea-2",
      "idea-3",
    ]);
  });

  it("the card standings carry the mark", () => {
    const s = state({ takes: [take("idea-4", T0)] });
    expect(cardStandings(s, catalog, localDay(T0))[0].explorer).toBe(true);
  });
});

describe("milestone gates", () => {
  it("holds the reader at a station until its review is passed", () => {
    // 3 cards = 30 read-free XP from quizzes + 2 active-day XP: past ur (20).
    const answers = collectN(12);
    const s = state({ answers });
    const xp = xpBreakdown(s, catalog).total;
    expect(xp).toBeGreaterThanOrEqual(60);
    // At ur by XP and beyond, but ur's review isn't passed: held at ur.
    expect(gatedStationIndex(s, catalog, stations)).toBe(1);
    expect(pendingMilestones(s, catalog, stations).map((m) => m.id)).toEqual([
      "station:ur",
      "cards:10",
      "book:genesis",
    ]);
  });

  it("a passed review lets the reader on; a failed one doesn't", () => {
    const answers = collectN(3);
    const notYet = state({
      answers,
      milestones: [sitting("station:ur", 3, 5, T0 + 10 * MIN)],
    });
    expect(gatedStationIndex(notYet, catalog, stations)).toBe(1);
    const passed = state({
      answers,
      milestones: [
        ...notYet.milestones,
        sitting("station:ur", 4, 5, T0 + 11 * MIN),
      ],
    });
    // 3 cards: 20 quiz XP + 2 day XP + 15 milestone XP = 37 < 60: still ur.
    expect(gatedStationIndex(passed, catalog, stations)).toBe(1);
    const more = state({
      answers: collectN(8),
      milestones: passed.milestones,
    });
    expect(gatedStationIndex(more, catalog, stations)).toBe(2);
  });

  it("a card milestone opened at a station holds the reader there, never back", () => {
    const answers = collectN(10);
    const s = state({
      answers,
      milestones: [sitting("station:ur", 5, 5, T0 + 3 * MIN)],
    });
    // cards:10 opened after ur's review was passed, while the reader was at
    // haran by XP? XP at that moment decides: the reader never goes back.
    const idx = gatedStationIndex(s, catalog, stations);
    const before = gatedStationIndex(s, catalog, stations, T0 + 9 * MIN - 1);
    expect(idx).toBeGreaterThanOrEqual(before);
    expect(pendingMilestones(s, catalog, stations).map((m) => m.id)).toContain(
      "cards:10",
    );
  });

  it("cards earned by reading open milestones without looping forever", () => {
    const takes = ideas.map((idea, i) => ({
      idea,
      at: T0 + i * MIN,
      day: localDay(T0 + i * MIN),
    }));
    const s = state({ takes });
    expect(() => gatedStationIndex(s, catalog, stations)).not.toThrow();
    expect(pendingMilestones(s, catalog, stations).length).toBeGreaterThan(0);
  });

  it("many reviews left waiting don't freeze the page", () => {
    // 40 one-card books, each collected a minute apart and never reviewed:
    // 44 waiting milestones, which doubled the work each until 2026-12-28.
    const books = Array.from({ length: 40 }, (_, i) => `book-${i + 1}`);
    const many: Catalog = {
      books: books.map((id) => ({
        id,
        title: id,
        ideas: [`${id}-idea`],
        questions: [{ quiz: `${id}-quiz`, q: "q1" }],
        cards: [{ idea: `${id}-idea`, quiz: `${id}-quiz`, questions: ["q1"] }],
      })),
    };
    const s = state({
      answers: books.map((id, i) => ({
        ...answer(`${id}-idea`, "q1", true, T0 + i * MIN),
        quiz: `${id}-quiz`,
        book: id,
      })),
    });
    const start = performance.now();
    // The first book's review opened with the first card: held at the start.
    expect(gatedStationIndex(s, many, stations)).toBe(0);
    // Every book's review, and the newest of the four card counts.
    expect(pendingMilestones(s, many, stations)).toHaveLength(41);
    expect(performance.now() - start).toBeLessThan(2000);
  });

  it("passing a later card milestone covers earlier ones", () => {
    const s = state({ milestones: [sitting("cards:30", 5, 5, T0)] });
    expect(isPassed(s, { id: "cards:10", kind: "cards", of: "10" })).toBe(true);
    expect(isPassed(s, { id: "cards:40", kind: "cards", of: "40" })).toBe(
      false,
    );
  });

  it("milestone XP is counted once per milestone", () => {
    const s = state({
      milestones: [
        sitting("station:ur", 5, 5, T0),
        sitting("station:ur", 5, 5, T0 + MIN),
        sitting("cards:10", 2, 5, T0 + 2 * MIN),
      ],
    });
    expect(xpBreakdown(s, catalog).milestones).toBe(XP.milestone);
  });

  it("levels follow XP alone: an open review never holds the reader back", () => {
    const s = state({ answers: collectN(12) });
    const j = journeySummary(s, catalog, stations, [], localDay(T0));
    expect(j.station?.index).toBe(
      stationFor(xpBreakdown(s, catalog).total, stations)!.index,
    );
    expect(j.waiting).toBe(false);
    expect(j.collectedCount).toBe(12);
    expect(j.cardsTotal).toBe(12);
    expect(j.canReview).toBe(true);
  });

  it("the summary lists the reviews passed, each once, for celebrations", () => {
    const s = state({
      answers: collectN(3),
      milestones: [
        sitting("station:ur", 2, 5, T0 + 5 * MIN),
        sitting("station:ur", 5, 5, T0 + 6 * MIN),
        sitting("station:ur", 4, 5, T0 + 7 * MIN),
      ],
    });
    const j = journeySummary(s, catalog, stations, [], localDay(T0));
    expect(j.passed).toEqual(["station:ur"]);
  });
});

describe("card standing", () => {
  it("strength grows with clean reviews and a miss marks practice", () => {
    const s = state({
      answers: collectN(3),
      milestones: [
        sitting("station:ur", 5, 5, T0 + 5 * MIN, ["idea-1", "idea-2"]),
        sitting(
          "cards:10",
          4,
          5,
          T0 + 6 * MIN,
          ["idea-1", "idea-2"],
          ["idea-2"],
        ),
      ],
    });
    const by = Object.fromEntries(
      cardStandings(s, catalog, localDay(T0)).map((c) => [c.idea, c]),
    );
    expect(by["idea-1"]).toMatchObject({ strength: 2, practice: false });
    expect(by["idea-2"]).toMatchObject({ strength: 1, practice: true });
    expect(by["idea-2"].weakness).toBeGreaterThan(by["idea-1"].weakness);
  });
});

const face = (i: number): CardFace => ({
  idea: `idea-${i}`,
  book: "genesis",
  bookTitle: "Genesis",
  title: `Idea ${i}`,
  summary: `Summary ${i}`,
  verse: { text: `Verse ${i}`, refLabel: `Genesis ${i}:1` },
  href: `/read/genesis/idea-${i}`,
  questions: [
    {
      quiz: `idea-${i}-quiz`,
      id: "q1",
      prompt: `Question ${i}`,
      choices: ["a", "b", "c"],
      answer: 1,
      explanation: "Because.",
      refLabel: `Genesis ${i}:1`,
    },
  ],
});

describe("building a review", () => {
  const all = Array.from({ length: 12 }, (_, i) => face(i + 1));

  it("is seeded: same seed, same sitting; new seed, new draw", () => {
    const args = { collected: all.slice(0, 6), all, weakness: new Map() };
    const a = buildReview({ ...args, seed: "station:ur#0" });
    const b = buildReview({ ...args, seed: "station:ur#0" });
    const c = buildReview({ ...args, seed: "station:ur#1" });
    expect(a).toEqual(b);
    expect(c).not.toEqual(a);
  });

  it("asks answered quiz questions again: up to 8 distinct, valid items", () => {
    for (const n of [3, 6, 12]) {
      const items = buildReview({
        collected: all.slice(0, n),
        all,
        weakness: new Map(),
        seed: `s${n}`,
      });
      const questions = all
        .slice(0, n)
        .reduce((k, c) => k + c.questions.length, 0);
      expect(items.length).toBe(Math.min(8, questions));
      expect(items.every((i) => i.kind === "question")).toBe(true);
      expect(items.length).toBeLessThanOrEqual(8);
      expect(new Set(items.map((i) => i.key)).size).toBe(items.length);
      for (const it of items) {
        expect(it.answer).toBeGreaterThanOrEqual(0);
        expect(it.answer).toBeLessThan(it.choices.length);
        expect(new Set(it.choices).size).toBe(it.choices.length);
      }
      // Only collected cards are reviewed.
      const ids = new Set(all.slice(0, n).map((c) => c.idea));
      expect(items.every((i) => ids.has(i.idea))).toBe(true);
    }
  });

  it("favours the weakest cards", () => {
    let weakShown = 0;
    for (let k = 0; k < 40; k++) {
      const items = buildReview({
        collected: all,
        all,
        weakness: new Map([["idea-7", 30]]),
        seed: `w${k}`,
      });
      if (items.some((i) => i.idea === "idea-7")) weakShown++;
    }
    expect(weakShown).toBeGreaterThanOrEqual(36);
  });

  it("puts the questions due today first, then fills from the weakest cards", () => {
    const q = (c: CardFace) => ({
      quiz: c.questions[0].quiz,
      question: c.questions[0],
    });
    const due = [
      { ...q(all[9]), book: "ruth", idea: all[9].idea },
      // a book's own quiz: no card behind it
      { ...q(all[10]), book: "ruth" },
    ];
    const items = buildReview({
      collected: all.slice(0, 6),
      all,
      weakness: new Map(),
      seed: "due",
      due,
    });
    expect(items.slice(0, 2).map((i) => i.why)).toEqual(["due", "due"]);
    expect(items[0].idea).toBe(all[9].idea);
    expect(items[1].idea).toBe("");
    expect(items[1].book).toBe("ruth");
    expect(items.slice(2).every((i) => i.why === "weak")).toBe(true);
    expect(items.length).toBe(6);
    // a due question from a collected card is not asked twice
    const twice = buildReview({
      collected: all.slice(0, 6),
      all,
      weakness: new Map(),
      seed: "due",
      due: [{ ...q(all[0]), idea: all[0].idea }],
    });
    expect(new Set(twice.map((i) => i.key)).size).toBe(twice.length);
    // no cards: the due questions alone
    const alone = buildReview({
      collected: [],
      all,
      weakness: new Map(),
      seed: "d",
      due,
    });
    expect(alone.length).toBe(2);
    // a missed book question records no card
    const r = sittingResult(alone, {});
    expect(r.missed).toEqual([all[9].idea]);
    // but the retry screen still gets it, to show its answer
    expect(r.missedBook.map((i) => i.key)).toEqual([alone[1].key]);
    const right = sittingResult(alone, { [alone[1].key]: alone[1].answer });
    expect(right.missedBook).toEqual([]);
  });

  it("scores a sitting and lists the cards shown and missed", () => {
    const items = buildReview({
      collected: all.slice(0, 5),
      all,
      weakness: new Map(),
      seed: "x",
    });
    const picked = Object.fromEntries(items.map((i) => [i.key, i.answer]));
    picked[items[0].key] = (items[0].answer + 1) % items[0].choices.length;
    const r = sittingResult(items, picked);
    expect(r.total).toBe(items.length);
    expect(r.right).toBe(items.length - 1);
    expect(r.missed).toEqual([items[0].idea]);
  });
});

describe("stored files from before milestones", () => {
  it("still read, with no milestone records", () => {
    const old = JSON.stringify({
      v: 1,
      reads: [],
      answers: [],
      lastViewed: null,
      seen: {},
    });
    expect(parseStored(old).state.milestones).toEqual([]);
    const file = JSON.stringify({
      kind: "myrtle-progress",
      progress: JSON.parse(old),
    });
    const r = parseImportFile(file);
    expect(r.ok && r.state.milestones).toEqual([]);
  });
});
