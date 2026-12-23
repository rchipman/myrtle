import { describe, expect, it } from "vitest";
import { passportWon } from "@/components/progress/won";
import { EMPTY_PROGRESS, type ProgressState } from "./model";
import type { PathInfo } from "./path";
import {
  drawPathTest,
  pathTestId,
  pathTestSize,
  pathTestStanding,
} from "./path-test";

const card = (idea: string) => ({
  idea,
  quiz: `${idea}-quiz`,
  questions: ["q1", "q2", "q3"],
});

// Six steps of two cards each: 36 questions.
const PATH: PathInfo = {
  id: "the-exodus",
  title: "The Exodus",
  summary: "A test path.",
  sessions: Array.from({ length: 6 }, (_, i) => ({
    id: `s${i + 1}`,
    title: `Step ${i + 1}`,
    era: "exodus",
    minutes: 15,
    ideas: [`a${i}`, `b${i}`],
    cards: [card(`a${i}`), card(`b${i}`)],
  })),
};

let clock = 1000;
const day = "2026-12-13";
const read = (idea: string) => ({
  idea,
  book: "exodus",
  session: "s",
  at: clock++,
  day,
});
const answer = (idea: string, q: string, correct = true) => ({
  quiz: `${idea}-quiz`,
  q,
  book: "exodus",
  idea,
  session: "s",
  choice: correct ? 0 : 1,
  correct,
  at: clock++,
  day,
});
const ideas = PATH.sessions.flatMap((s) => s.ideas);
/** Every step read and every card answered; `wrong` questions missed. */
const finished = (wrong = 0): Partial<ProgressState> => {
  const answers = ideas.flatMap((i) =>
    ["q1", "q2", "q3"].map((q) => answer(i, q)),
  );
  // Misses after the cards are held: the passport stays full.
  for (let n = 0; n < wrong; n++)
    answers.push(
      answer(ideas[n % ideas.length], ["q1", "q2", "q3"][n % 3], false),
    );
  return { reads: ideas.map(read), answers };
};
const scholar = { mode: { mode: "scholar" as const, at: 1 } };
const sitting = (right: number, total: number) => ({
  milestone: pathTestId(PATH.id),
  right,
  total,
  shown: [],
  missed: [],
  at: clock++,
  day,
});
const state = (over: Partial<ProgressState>): ProgressState => ({
  ...EMPTY_PROGRESS,
  ...over,
});

describe("pathTestSize", () => {
  it("asks about two per step, from 5 to 25", () => {
    expect(pathTestSize(1, 100)).toBe(5);
    expect(pathTestSize(6, 100)).toBe(12);
    expect(pathTestSize(19, 100)).toBe(25);
    expect(pathTestSize(29, 100)).toBe(25);
  });
  it("never asks more than the path has", () => {
    expect(pathTestSize(6, 4)).toBe(4);
  });
});

describe("drawPathTest", () => {
  it("draws two per step here, from every step, the same for the same seed", () => {
    const t = drawPathTest(PATH, "the-exodus#0");
    expect(t).toHaveLength(12);
    expect(new Set(t.map((x) => x.step))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    expect(new Set(t.map((x) => `${x.quiz}/${x.q}`)).size).toBe(12);
    expect(drawPathTest(PATH, "the-exodus#0")).toEqual(t);
    for (const x of t) expect(x.quiz).toBe(`${x.idea}-quiz`);
  });
  it("can draw differently for another sitting", () => {
    const keys = (s: string) =>
      drawPathTest(PATH, s)
        .map((x) => `${x.quiz}/${x.q}`)
        .join();
    expect(
      new Set(["#0", "#1", "#2", "#3"].map((n) => keys(`the-exodus${n}`))).size,
    ).toBeGreaterThan(1);
  });
});

describe("pathTestStanding", () => {
  it("stays shut for an Explorer, even with a full passport", () => {
    const s = pathTestStanding(state(finished()), PATH);
    expect(s.finished).toBe(true);
    expect(s.open).toBe(false);
    expect(s.tier).toBeNull();
  });
  it("stays shut for a Scholar until every step is stamped", () => {
    const s = pathTestStanding(
      state({ ...scholar, reads: [read("a0")], answers: [] }),
      PATH,
    );
    expect(s.finished).toBe(false);
    expect(s.open).toBe(false);
  });
  it("opens for a Scholar with a full passport; no seal before a sitting", () => {
    const s = pathTestStanding(state({ ...scholar, ...finished() }), PATH);
    expect(s.open).toBe(true);
    expect(s.questions).toEqual({ answered: 36, right: 36, total: 36 });
    expect(s.tier).toBeNull();
  });
  it("seals at the lower of the card questions and the best sitting", () => {
    const at = (wrong: number, ...sits: Array<[number, number]>) =>
      pathTestStanding(
        state({
          ...scholar,
          ...finished(wrong),
          milestones: sits.map(([r, t]) => sitting(r, t)),
        }),
        PATH,
      ).tier;
    expect(at(0, [12, 12])).toBe("gold");
    expect(at(0, [11, 12])).toBe("silver");
    expect(at(0, [10, 12])).toBe("bronze");
    expect(at(0, [9, 12])).toBeNull();
    expect(at(0, [9, 12], [12, 12])).toBe("gold"); // the best sitting counts
    expect(at(3, [12, 12])).toBe("silver"); // 33 of 36 right on the cards
    expect(at(8, [12, 12])).toBeNull(); // 28 of 36: under 80%
  });
  it("ignores answers given outside the path", () => {
    const outside = { ...answer("a0", "q1", false), session: undefined };
    const s = pathTestStanding(
      state({
        ...scholar,
        ...finished(),
        answers: [...finished().answers!, outside],
      }),
      PATH,
    );
    expect(s.questions.right).toBe(36);
  });
});

describe("passportWon", () => {
  it("is the stamp when full, the seal's tier once passed", () => {
    expect(passportWon(false)).toBeUndefined();
    expect(passportWon(false, "gold")).toBeUndefined();
    expect(passportWon(true)).toBe("stamp");
    expect(passportWon(true, null)).toBe("stamp");
    expect(passportWon(true, "silver")).toBe("silver");
  });
});

describe("the path test needs a gilt passport (passport-two-stamps)", () => {
  const scholar = { mode: { mode: "scholar" as const, at: 1 } };
  const inked = {
    ...EMPTY_PROGRESS,
    ...scholar,
    seen: Object.fromEntries(
      PATH.sessions.map((s) => [`stop:${PATH.id}:${s.id}`, 5]),
    ),
  } as ProgressState;
  it("a finished passport of ink stamps does not open it", () => {
    const s = pathTestStanding(inked, PATH);
    expect(s.finished).toBe(true);
    expect(s.gilded).toBe(false);
    expect(s.open).toBe(false);
  });
});
