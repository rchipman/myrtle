import { describe, expect, it } from "vitest";
import { endsSentence, lintParagraph, sentenceCount } from "./style";
describe("sentenceCount", () => {
  it("counts a chapter summary's sentences, quotes and all", () => {
    expect(
      sentenceCount('The crowds shout "Hosanna!" The next day he leaves.'),
    ).toBe(2);
    expect(sentenceCount('"Help my unbelief!", he says, and it is done.')).toBe(
      1,
    );
    expect(sentenceCount("One, two: three. Four? Five.")).toBe(3);
    expect(sentenceCount("One. Two. An unfinished third")).toBe(3);
    expect(endsSentence("One. An unfinished second")).toBe(false);
    expect(endsSentence('He asks, "Who?"')).toBe(true);
  });
});

describe("lintParagraph", () => {
  it("holds the hard-passage wording, and leaves drapes and grapes alone", () => {
    const errors = (s: string) =>
      lintParagraph(s).filter((i) => i.level === "error").length;
    expect(errors("A local ruler's son rapes Dinah.")).toBe(1);
    expect(errors("He forces himself on her.")).toBe(0);
    expect(errors("Grapes, drapes and a scraped knee.")).toBe(0);
  });
});
