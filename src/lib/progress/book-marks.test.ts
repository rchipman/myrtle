import { describe, expect, it } from "vitest";
import { bookMarks, shareTier } from "./book-marks";
import type { ChapterQuizRef } from "./chapters";
import { EMPTY_PROGRESS, type ProgressState } from "./model";

const day = "2026-12-15";
let t = 0;
const quizzes: ChapterQuizRef[] = [1, 2, 3].map((c) => ({
  chapter: c,
  quiz: `ruth-chapter-${c}`,
  questions: ["q1", "q2", "q3", "q4", "q5"],
}));
const ans = (c: number, q: string, correct: boolean) => ({
  quiz: `ruth-chapter-${c}`,
  q,
  book: "ruth",
  choice: 0,
  correct,
  at: ++t,
  day,
});
const state = (over: Partial<ProgressState>): ProgressState => ({
  ...EMPTY_PROGRESS,
  ...over,
});

describe("shareTier", () => {
  it("follows the bookmark tiers", () => {
    expect(shareTier(1)).toBe("gold");
    expect(shareTier(0.9)).toBe("silver");
    expect(shareTier(0.8)).toBe("bronze");
    expect(shareTier(0.79)).toBeNull();
  });
});

describe("bookMarks", () => {
  it("reads each chapter's three marks from what is stored", () => {
    const s = state({
      chapters: [
        { book: "ruth", chapter: 1, read: true, at: ++t, day },
        { book: "ruth", chapter: 2, read: true, at: ++t, day },
        { book: "ruth", chapter: 2, read: false, at: ++t, day },
      ],
      answers: [
        // chapter 1: all five, four right on the latest answers
        ...["q1", "q2", "q3", "q4"].map((q) => ans(1, q, true)),
        ans(1, "q5", true),
        ans(1, "q5", false),
        // chapter 2: two of five answered, not yet taken
        ans(2, "q1", true),
        ans(2, "q2", true),
      ],
      reflections: [{ session: "book-ruth-1", text: "A note.", at: ++t, day }],
    });
    const m = bookMarks(s, "ruth", 4, quizzes, [{ from: 1, to: 2 }]);
    expect(m.chapters[0]).toMatchObject({
      read: true,
      quiz: { answered: 5, right: 4, taken: true, tier: "bronze" },
      reflected: true,
    });
    expect(m.chapters[1]).toMatchObject({
      read: false,
      quiz: { answered: 2, taken: false, tier: null },
      reflected: true,
    });
    // chapter 3 sits in no arc: the book's own note counts, and there is none
    expect(m.chapters[2]).toMatchObject({
      quiz: { answered: 0 },
      reflected: false,
    });
    // chapter 4 has no quiz
    expect(m.chapters[3].quiz).toBeNull();
    expect(m).toMatchObject({ read: 1, quizzes: 3, quizzed: 1, reflected: 2 });
  });

  it("counts a guided answer under the book's key for chapters outside every arc", () => {
    const s = state({
      reflections: [{ session: "book-ruth-q2", text: "Yes.", at: ++t, day }],
    });
    const m = bookMarks(s, "ruth", 4, [], [{ from: 1, to: 2 }]);
    expect(m.chapters.map((c) => c.reflected)).toEqual([
      false,
      false,
      true,
      true,
    ]);
  });

  it("ignores a cleared note", () => {
    const s = state({
      reflections: [{ session: "book-ruth", text: "  ", at: ++t, day }],
    });
    expect(bookMarks(s, "ruth", 2, [], []).reflected).toBe(0);
  });
});
