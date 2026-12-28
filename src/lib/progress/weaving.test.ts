import { describe, expect, it } from "vitest";
import { weavingStanding, type WeavingSittings } from "./weaving";
import { EMPTY_PROGRESS, type ProgressState } from "./model";

const dive: WeavingSittings = {
  quiz: "deep-dive-abraham",
  sittings: [
    { id: "the-story", questions: ["a", "b"] },
    { id: "the-world", questions: ["c"] },
    { id: "the-readings", questions: ["d"] },
    { id: "the-legacy", questions: ["e", "f"] },
  ],
};

const answered = (qs: Array<[string, boolean]>): ProgressState => ({
  ...EMPTY_PROGRESS,
  answers: qs.map(([q, correct], i) => ({
    quiz: dive.quiz,
    q,
    dive: "abraham",
    choice: 0,
    correct,
    at: 1_000 + i,
    day: "2026-12-20",
  })),
});

describe("a deep dive's weaving", () => {
  it("weaves nothing before a sitting is finished", () => {
    const s = weavingStanding(answered([["a", true]]), dive);
    expect(s).toMatchObject({
      done: 0,
      offLoom: false,
      next: "the-story",
      // begun, so the shelf says Continue, though no band is woven
      begun: true,
    });
    expect(weavingStanding(answered([]), dive).begun).toBe(false);
  });

  it("weaves a band for each sitting whose questions all have an answer, right or not", () => {
    const s = weavingStanding(
      answered([
        ["a", true],
        ["b", false],
        ["c", true],
      ]),
      dive,
    );
    expect(s).toMatchObject({ done: 2, offLoom: false, diamond: false });
    expect(s.next).toBe("the-readings");
  });

  it("comes off the loom when every sitting is finished, and gets its diamond only when every answer is right", () => {
    const qs = ["a", "b", "c", "d", "e", "f"];
    const woven = weavingStanding(
      answered(qs.map((q) => [q, q !== "e"])),
      dive,
    );
    expect(woven).toMatchObject({ offLoom: true, diamond: false });
    expect(woven.next).toBeUndefined();
    // the latest answer counts: putting the miss right earns the diamond
    const earned = weavingStanding(
      answered([
        ...qs.map((q): [string, boolean] => [q, q !== "e"]),
        ["e", true],
      ]),
      dive,
    );
    expect(earned).toMatchObject({ offLoom: true, diamond: true });
  });
});
