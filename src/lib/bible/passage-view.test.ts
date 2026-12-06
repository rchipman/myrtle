import { describe, expect, it } from "vitest";
import { buildPassageBlocks } from "./passage-view";
import { getChapter } from "./text-core";

const bsb = (book: string, ch: number) => getChapter("BSB", book, ch);
const versesOf = (blocks: ReturnType<typeof buildPassageBlocks>) =>
  blocks.flatMap((b) => (b.type === "verses" ? b.verses : []));

describe("buildPassageBlocks", () => {
  it("numbers the verses of a single range", () => {
    const blocks = buildPassageBlocks("Ruth 1:16-17", bsb);
    expect(blocks).toHaveLength(1);
    const verses = versesOf(blocks);
    expect(verses.map((v) => v.label)).toEqual(["16", "17"]);
    expect(verses[0].text).toMatch(/Do not urge me to leave you/);
  });

  it("names the chapter where a passage crosses one", () => {
    const blocks = buildPassageBlocks("Ruth 1:22-2:1", bsb);
    expect(versesOf(blocks).map((v) => v.label)).toEqual(["22", "2:1"]);
  });

  it("splits separate ranges into separate blocks", () => {
    const blocks = buildPassageBlocks("Ruth 1:1; 3:10", bsb);
    expect(blocks.map((b) => b.type)).toEqual(["verses", "verses"]);
  });

  it("skips verses omitted in a translation but keeps the run going", () => {
    const blocks = buildPassageBlocks("Matt 17:20-22", bsb);
    expect(versesOf(blocks).map((v) => v.verse)).toEqual([20, 22]);
    // 22 opens a new BSB section, so the run breaks there, not at the gap.
    expect(blocks.map((b) => b.type)).toEqual(["verses", "heading", "verses"]);
  });

  it("starts a new block at a section heading", () => {
    const chapter = {
      headings: [{ before: 2, text: "A heading" }],
      verses: [
        { v: 1, text: "One." },
        { v: 2, text: "Two." },
      ],
    };
    const blocks = buildPassageBlocks("Ruth 1:1-2", () => chapter);
    expect(blocks.map((b) => b.type)).toEqual(["verses", "heading", "verses"]);
  });

  it("leaves out a heading on the passage's first verse", () => {
    const chapter = {
      headings: [{ before: 1, text: "A heading" }],
      verses: [{ v: 1, text: "One." }],
    };
    const blocks = buildPassageBlocks("Ruth 1:1", () => chapter);
    expect(blocks.map((b) => b.type)).toEqual(["verses"]);
  });

  it("rejects a reference that does not parse", () => {
    expect(() => buildPassageBlocks("not a ref", bsb)).toThrow();
  });
});
