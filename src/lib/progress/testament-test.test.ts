import { describe, expect, it } from "vitest";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { bibleAwards } from "./bible-awards";
import { bookTestId, bookTestStanding, type ChapterQuizRef } from "./chapters";
import { EMPTY_PROGRESS, MilestoneRecord, type ProgressState } from "./model";
import { bibleBookProgress } from "./rules";
import {
  drawTestamentTest,
  TESTAMENT_TEST_SIZE,
  testamentBooks,
  testamentTestHref,
  testamentTestId,
  testamentTestName,
  testamentTestStanding,
  type TestamentChapter,
} from "./testament-test";

const NT = testamentBooks("NT");
/** Three questions on every chapter, as the real quizzes have. */
const refs = (book: string, chapters: number): ChapterQuizRef[] =>
  Array.from({ length: chapters }, (_, i) => ({
    chapter: i + 1,
    quiz: `${book}-${i + 1}`,
    questions: ["q1", "q2", "q3"],
  }));
const CHAPTERS: TestamentChapter[] = NT.flatMap((b) =>
  refs(bookSlug(b), b.chapters).map((c) => ({ ...c, book: bookSlug(b) })),
);

const day = "2026-12-28";
const sitting = (milestone: string, right: number, total: number) => ({
  milestone,
  right,
  total,
  shown: [],
  missed: [],
  at: 5000,
  day,
});
/** A Scholar with every New Testament book read, answered right and tested,
 * but for `unsealed`; the first `wrong` questions are missed. */
function sealed({
  unsealed,
  wrong = 0,
  test,
}: {
  unsealed?: string;
  wrong?: number;
  test?: [number, number];
} = {}): ProgressState {
  return {
    ...EMPTY_PROGRESS,
    mode: { mode: "scholar", at: 1 },
    chapters: CHAPTERS.map((c, i) => ({
      book: c.book,
      chapter: c.chapter,
      read: true,
      at: i + 1,
      day,
    })),
    answers: CHAPTERS.flatMap((c, i) =>
      c.questions.map((q, k) => ({
        quiz: c.quiz,
        q,
        book: c.book,
        choice: 0,
        correct: i * 3 + k >= wrong,
        at: 1000 + i * 3 + k,
        day,
      })),
    ),
    milestones: [
      ...NT.map(bookSlug)
        .filter((id) => id !== unsealed)
        .map((id) => sitting(bookTestId(id), 10, 10)),
      ...(test ? [sitting(testamentTestId("NT"), ...test)] : []),
    ],
  };
}
const standing = (state: ProgressState, t: "OT" | "NT" = "NT") =>
  testamentTestStanding(
    state,
    t,
    new Map(
      NT.map((b) => {
        const id = bookSlug(b);
        return [id, bookTestStanding(state, id, refs(id, b.chapters))];
      }),
    ),
    bibleBookProgress(state),
  );

describe("the testament test's draw", () => {
  const draw = drawTestamentTest(CHAPTERS, "NT#0");

  it("asks 25 different questions, in the testament's order", () => {
    expect(draw).toHaveLength(TESTAMENT_TEST_SIZE);
    expect(new Set(draw.map((d) => `${d.quiz}.${d.q}`)).size).toBe(25);
    const at = draw.map((d) => CHAPTERS.findIndex((c) => c.quiz === d.quiz));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    for (const d of draw) expect(d.quiz).toBe(`${d.book}-${d.chapter}`);
  });

  it("spreads from the first book to the last", () => {
    const at = draw.map((d) => CHAPTERS.findIndex((c) => c.quiz === d.quiz));
    const quarter = CHAPTERS.length / 4;
    for (let k = 0; k < 4; k++)
      expect(
        at.filter((i) => i >= k * quarter && i < (k + 1) * quarter).length,
      ).toBeGreaterThanOrEqual(5);
  });

  it("is the same for a seed and fresh for the next sitting", () => {
    expect(drawTestamentTest(CHAPTERS, "NT#0")).toEqual(draw);
    expect(drawTestamentTest(CHAPTERS, "NT#1")).not.toEqual(draw);
  });
});

describe("the testament test's standing", () => {
  it("opens for a Scholar with a seal on every book", () => {
    expect(standing(sealed())).toMatchObject({
      open: true,
      best: null,
      tier: null,
      books: { sealed: 27, total: 27, next: null },
      questions: { answered: 780, right: 780, total: 780 },
    });
    expect(standing({ ...sealed(), mode: null }).open).toBe(false);
    expect(standing(sealed(), "OT").open).toBe(false);
  });

  it("stays shut one book short, and names that book", () => {
    const s = standing(sealed({ unsealed: "jude" }));
    expect(s.open).toBe(false);
    expect(s.books).toEqual({ sealed: 26, total: 27, next: "jude" });
    // a book tested but with a chapter unread has no seal either
    const unread = sealed();
    unread.chapters = unread.chapters.filter((c) => c.book !== "mark");
    expect(standing(unread).books.next).toBe("mark");
  });

  it("gives the lower of the best sitting and the questions right", () => {
    const tier = (o: Parameters<typeof sealed>[0]) => standing(sealed(o)).tier;
    expect(tier({ test: [19, 25] })).toBeNull();
    expect(tier({ test: [20, 25] })).toBe("bronze");
    expect(tier({ test: [23, 25] })).toBe("silver");
    expect(tier({ test: [25, 25] })).toBe("gold");
    // one chapter question wrong: gold waits
    expect(tier({ test: [25, 25], wrong: 1 })).toBe("silver");
  });

  it("stays open once sat, when a miss takes a book's seal away", () => {
    // Matthew's first 20 of 84 wrong: under 80%, so no seal
    expect(standing(sealed({ wrong: 20 })).open).toBe(false);
    const s = standing(sealed({ wrong: 20, test: [25, 25] }));
    expect(s.books.next).toBe("matthew");
    expect(s.open).toBe(true);
    expect(s.tier).toBe("silver");
  });

  it("holds the tier back while a chapter is unread, as the award does", () => {
    const state = sealed({ test: [25, 25] });
    state.chapters = state.chapters.filter((c) => c.book !== "jude");
    expect(standing(state)).toMatchObject({ open: true, tier: null });
  });

  it("gives the whole Bible the lower testament's tier", () => {
    const read = BOOKS.map((b) => ({
      id: bookSlug(b),
      chaptersRead: b.chapters,
      chaptersTotal: b.chapters,
      reflected: false,
    }));
    const whole = bibleAwards(read, { OT: "bronze", NT: "gold" })[0];
    expect([whole.id, whole.highest]).toEqual(["whole", "bronze"]);
    expect(bibleAwards(read, { NT: "gold" })[0].highest).toBe("explorer");
  });
});

it("keeps a sitting under an id the store takes, never a book test's", () => {
  for (const t of ["OT", "NT"] as const) {
    expect(
      MilestoneRecord.safeParse(sitting(testamentTestId(t), 25, 25)).error,
    ).toBeUndefined();
    expect(testamentTestId(t).startsWith("test:")).toBe(false);
  }
  expect(testamentTestName("testamenttest:new-testament")).toBe(
    "New Testament test",
  );
  expect(testamentTestName("test:ruth")).toBeNull();
  expect(testamentTestHref("OT")).toBe("/journey/awards/old-testament/test");
});
