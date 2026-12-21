import { describe, expect, it } from "vitest";
import { expectedMs, tooLong } from "./narration-clip.mjs";

const line =
  "David has won a battle, but not yet a throne. Next, a king after God's heart, and a prophet who will not stay silent.";

describe("narration clip guard", () => {
  it("expects about 2.6 words a second", () => {
    expect(expectedMs(line)).toBe(Math.round((24 / 2.6) * 1000));
  });
  it("keeps a clip that runs as long as its words", () => {
    expect(tooLong(9800, line)).toBeNull();
  });
  it("refuses a clip that speaks its instructions too", () => {
    // what Rob heard: 22.9 s for 24 words, 13 s of style note first
    expect(tooLong(22912, line)).toMatch(/22\.9 s for 9\.5 s/);
  });
  it("allows 5 s of slack and a tenth of the clip", () => {
    const want = expectedMs(line) + 240;
    const slack = 5000 + want / 10;
    expect(tooLong(want + slack, line)).toBeNull();
    expect(tooLong(want + slack + 1, line)).not.toBeNull();
  });
  it("keeps a long idea read a little slowly", () => {
    // _idea/dry-bones on the first fetch: 71.2 s for 62.2 s of words
    const words = Array(Math.round(62 * 2.6))
      .fill("word")
      .join(" ");
    expect(tooLong(71200, words)).toBeNull();
    // but not with the old style note read out first
    expect(tooLong(62000 + 13000, words)).not.toBeNull();
  });
});
