import { describe, expect, it } from "vitest";
import { LONG_VERSES, LONG_WORDS, quoteCaption } from "./quote-caption";

const words = (n: number) => Array(n).fill("word").join(" ");
const verses = (n: number) => Array.from({ length: n }, (_, i) => ({ n: i }));

describe("quoteCaption", () => {
  it("keeps a short quote's name under it", () => {
    expect(quoteCaption([{ text: words(12) }])).toBe("below");
    expect(quoteCaption([{ text: words(40), numbers: verses(2) }])).toBe(
      "below",
    );
    expect(quoteCaption([{ text: words(LONG_WORDS) }])).toBe("below");
  });

  it("names a passage of three verses above, however short", () => {
    expect(
      quoteCaption([{ text: words(14), numbers: verses(LONG_VERSES) }]),
    ).toBe("above");
  });

  it("names a wordy passage above, even a single verse", () => {
    expect(quoteCaption([{ text: words(LONG_WORDS + 1) }])).toBe("above");
  });

  it("names every passage of a set above", () => {
    expect(quoteCaption([{ text: words(5) }, { text: words(5) }])).toBe(
      "above",
    );
  });

  it("judges the quote as given, not its other translation", () => {
    const quote = { text: words(50), alt: { text: words(90) } };
    expect(quoteCaption([quote])).toBe("below");
  });
});
