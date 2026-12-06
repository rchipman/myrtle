import { describe, expect, it } from "vitest";
import {
  dialogueRanges,
  emphasise,
  isUtterance,
  markDialogue,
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

describe("dialogue", () => {
  it("bolds utterances, not words being discussed", () => {
    expect(isUtterance("Take this cup from Me.")).toBe(true);
    expect(isUtterance("Hosanna!")).toBe(true);
    expect(isUtterance("Who do you say I am?")).toBe(true);
    expect(isUtterance("Abba, Father,")).toBe(true);
    expect(isUtterance("uncover,")).toBe(false);
    expect(isUtterance("deacon")).toBe(false);
    expect(isUtterance("atoning sacrifice")).toBe(false);
  });

  it("finds ranges with the quote marks, and gives up when unbalanced", () => {
    const t = "He says, “Take this cup from Me.” A “deacon” serves.";
    expect(dialogueRanges(t).map(([s, e]) => t.slice(s, e))).toEqual([
      "“Take this cup from Me.”",
    ]);
    expect(dialogueRanges("He says, “Take this cup from Me.")).toEqual([]);
  });

  it("cuts runs at quote edges and marks chips inside a quote", () => {
    const chip = { text: "Temple", entry: "temple" };
    const runs = emphasise<typeof chip>([
      "Then: “Yet **not what I will** in the ",
      chip,
      " today.” Done.",
    ]);
    const marked = markDialogue(runs, (c) => c.text);
    const flat = marked.map((r) => [
      typeof r.part === "string" ? r.part : `[${r.part.text}]`,
      r.strong,
      r.dialogue,
    ]);
    expect(flat).toEqual([
      ["Then: ", false, false],
      ["“Yet ", false, true],
      ["not what I will", true, true],
      [" in the ", false, true],
      ["[Temple]", false, true],
      [" today.”", false, true],
      [" Done.", false, false],
    ]);
  });
});
