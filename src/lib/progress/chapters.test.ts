import { describe, expect, it } from "vitest";
import { EMPTY_PROGRESS, type ProgressState } from "./model";
import {
  bookTestStanding,
  drawBookTest,
  passedChapters,
  testSize,
  tierFor,
  type ChapterQuizRef,
} from "./chapters";

const day = "2026-12-06";
const chapters = (n: number): ChapterQuizRef[] =>
  Array.from({ length: n }, (_, i) => ({
    chapter: i + 1,
    quiz: `ruth-chapter-${i + 1}`,
    questions: ["q1", "q2", "q3"],
  }));
let t = 0;
const ans = (quiz: string, q: string, correct: boolean) => ({
  quiz,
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

describe("passedChapters", () => {
  it("passes a chapter once every question is right at once, and keeps it", () => {
    const cs = chapters(2);
    const s = state({
      answers: [
        ans("ruth-chapter-1", "q1", true),
        ans("ruth-chapter-1", "q2", false),
        ans("ruth-chapter-1", "q3", true),
        ans("ruth-chapter-1", "q2", true),
        ans("ruth-chapter-1", "q1", false),
        ans("ruth-chapter-2", "q1", true),
      ],
    });
    expect([...passedChapters(s, cs).keys()]).toEqual([1]);
  });
});

describe("drawBookTest", () => {
  it("is the same for the same seed and spreads across the book", () => {
    const cs = chapters(50);
    const a = drawBookTest(cs, "x");
    expect(drawBookTest(cs, "x")).toEqual(a);
    expect(a).toHaveLength(15);
    expect(new Set(a.map((x) => x.chapter)).size).toBe(15);
    // one per run of chapters: the first and last runs are both asked about
    expect(a[0].chapter).toBeLessThanOrEqual(4);
    expect(a[14].chapter).toBeGreaterThanOrEqual(47);
  });
  it("asks at least five in a short book, without repeating a question", () => {
    const a = drawBookTest(chapters(4), "y");
    expect(a).toHaveLength(5);
    expect(new Set(a.map((x) => `${x.quiz}/${x.q}`)).size).toBe(5);
    expect(new Set(a.map((x) => x.chapter)).size).toBe(4);
  });
  it("never asks more than the pool holds", () => {
    expect(testSize(1, 3)).toBe(3);
  });
});

describe("tiers", () => {
  it("takes the lower of the two shares", () => {
    expect(tierFor(1, 1)).toBe("gold");
    expect(tierFor(1, 0.93)).toBe("silver");
    expect(tierFor(0.85, 1)).toBe("bronze");
    expect(tierFor(0.79, 1)).toBeNull();
  });
  it("opens the test when every chapter question is answered", () => {
    const cs = chapters(1);
    const s = state({
      answers: [
        ans("ruth-chapter-1", "q1", true),
        ans("ruth-chapter-1", "q2", true),
        ans("ruth-chapter-1", "q3", false),
      ],
      milestones: [
        {
          milestone: "test:ruth",
          right: 5,
          total: 5,
          shown: ["c1"],
          missed: [],
          at: 99,
          day,
        },
      ],
    });
    const st = bookTestStanding(s, "ruth", cs);
    expect(st.open).toBe(true);
    expect(st.questions.right).toBe(2);
    expect(st.tier).toBeNull(); // 2 of 3 is under 80%
  });
});
