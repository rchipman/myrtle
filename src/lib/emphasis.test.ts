import { describe, expect, it } from "vitest";
import {
  emphasise,
  emphasisBalanced,
  emphasisPhrases,
  stripEmphasis,
} from "./emphasis";
import { chipParagraphs } from "./then-now";

describe("emphasis", () => {
  it("strips markers and finds phrases", () => {
    const p = "God made a **good world**, and said so.";
    expect(stripEmphasis(p)).toBe("God made a good world, and said so.");
    expect(emphasisPhrases(p)).toEqual(["good world"]);
    expect(emphasisBalanced(p)).toBe(true);
    expect(emphasisBalanced("one **two")).toBe(false);
    expect(emphasisPhrases("one **two")).toEqual([]);
  });

  it("splits plain text into strong and plain runs", () => {
    expect(emphasise(["a **b** c"])).toEqual([
      { part: "a ", strong: false },
      { part: "b", strong: true },
      { part: " c", strong: false },
    ]);
  });

  it("leaves unbalanced or unmarked text as written", () => {
    expect(emphasise(["a **b c"])).toEqual([
      { part: "a **b c", strong: false },
    ]);
    expect(emphasise(["plain"])).toEqual([{ part: "plain", strong: false }]);
  });

  it("carries emphasis across a chip", () => {
    const chip = { text: "cubits", entry: "cubit" };
    expect(emphasise(["about **six ", chip, " high** it"])).toEqual([
      { part: "about ", strong: false },
      { part: "six ", strong: true },
      { part: chip, strong: true },
      { part: " high", strong: true },
      { part: " it", strong: false },
    ]);
  });

  it("works on chipped paragraphs: markers stay in the plain runs", () => {
    const [segs] = chipParagraphs(
      ["Boaz met them at the **city gate**, as was the custom."],
      [{ id: "city-gate", kind: "custom", term: "city gate", forms: [] }],
    );
    const runs = emphasise(segs);
    expect(runs).toContainEqual({
      part: { text: "city gate", entry: "city-gate" },
      strong: true,
    });
    expect(
      runs.map((r) => (typeof r.part === "string" ? r.part : r.part.text)),
    ).toEqual(["Boaz met them at the ", "city gate", ", as was the custom."]);
  });
});
