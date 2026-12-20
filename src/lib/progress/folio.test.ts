import { describe, expect, it } from "vitest";
import { folioStanding, type FolioSittings } from "./folio";
import { EMPTY_PROGRESS, type ProgressState } from "./model";

const dive: FolioSittings = {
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

describe("a deep dive's folio", () => {
  it("draws nothing before a sitting is finished", () => {
    const s = folioStanding(answered([["a", true]]), dive);
    expect(s).toMatchObject({
      done: 0,
      sides: 0,
      gilt: false,
      next: "the-story",
      // begun, so the shelf says Continue, though no side is drawn
      begun: true,
    });
    expect(folioStanding(answered([]), dive).begun).toBe(false);
  });

  it("draws a side for each sitting whose questions all have an answer, right or not", () => {
    const s = folioStanding(
      answered([
        ["a", true],
        ["b", false],
        ["c", true],
      ]),
      dive,
    );
    expect(s).toMatchObject({ done: 2, sides: 2, gilt: false, diamond: false });
    expect(s.next).toBe("the-readings");
  });

  it("gilds when every sitting is finished, and fills the diamond only when every answer is right", () => {
    const qs = ["a", "b", "c", "d", "e", "f"];
    const drawn = folioStanding(answered(qs.map((q) => [q, q !== "e"])), dive);
    expect(drawn).toMatchObject({ sides: 4, gilt: true, diamond: false });
    expect(drawn.next).toBeUndefined();
    // the latest answer counts: putting the miss right earns the diamond
    const earned = folioStanding(
      answered([
        ...qs.map((q): [string, boolean] => [q, q !== "e"]),
        ["e", true],
      ]),
      dive,
    );
    expect(earned).toMatchObject({ gilt: true, diamond: true });
  });

  it("keeps the last side for the last sitting when a dive has three", () => {
    const three = { ...dive, sittings: dive.sittings.slice(0, 3) };
    const s = folioStanding(
      answered([
        ["a", true],
        ["b", true],
        ["c", true],
      ]),
      three,
    );
    expect(s).toMatchObject({ done: 2, sides: 3, gilt: false });
  });
});
