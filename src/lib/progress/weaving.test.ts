import { describe, expect, it } from "vitest";
import {
  allWovenKeys,
  weavingStanding,
  wovenKeys,
  type WeavingSittings,
} from "./weaving";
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

describe("what of a weaving has been watched", () => {
  const abraham = { id: "abraham", ...dive };

  it("keeps a key for each band woven, and one for the whole off the loom", () => {
    const two = answered([
      ["a", true],
      ["b", false],
      ["c", true],
    ]);
    expect(wovenKeys(abraham, weavingStanding(two, dive))).toEqual([
      "weaving:abraham:the-story",
      "weaving:abraham:the-world",
    ]);
    const all = answered(
      ["a", "b", "c", "d", "e", "f"].map((q) => [q, true] as [string, boolean]),
    );
    expect(wovenKeys(abraham, weavingStanding(all, dive)).at(-1)).toBe(
      "weaving:abraham",
    );
  });

  it("finds them for every dive in the catalog, passing over one without sittings", () => {
    const catalog = {
      books: [],
      dives: [
        { ...abraham, questions: ["a", "b", "c", "d", "e", "f"] },
        { id: "ruth", quiz: "deep-dive-ruth", questions: ["x"] },
      ],
    };
    expect(allWovenKeys(answered([["c", true]]), catalog)).toEqual([
      "weaving:abraham:the-world",
    ]);
  });
});
