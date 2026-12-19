import { describe, expect, it } from "vitest";
import {
  chapterLabel,
  expandRef,
  formatRef,
  isValidRef,
  parseRef,
} from "./reference";

describe("parseRef", () => {
  it.each([
    ["Ruth 1:16-17", "Ruth.1.16-Ruth.1.17"],
    ["Ruth 1:16–17", "Ruth.1.16-Ruth.1.17"],
    ["Gen 12:1-3; 15:5", "Gen.12.1-Gen.12.3,Gen.15.5"],
    ["1 Cor 13", "1Cor.13.1-1Cor.13.13"],
    ["Jn 3:16", "John.3.16"],
    ["Jude 3", "Jude.1.3"],
    ["Psalm 23", "Ps.23.1-Ps.23.6"],
    ["Song of Songs 2:1", "Song.2.1"],
    ["Matt 5:3, 5", "Matt.5.3,Matt.5.5"],
  ])("%s → %s", (input, osis) => {
    expect(parseRef(input)?.osis).toBe(osis);
  });

  it.each([
    "Ruth 5:1",
    "John 3:99",
    "Hezekiah 1:1",
    "",
    "see Ruth 1:16 for more",
    "Ruth 1:16 and then",
  ])("rejects %j", (input) => {
    expect(isValidRef(input)).toBe(false);
  });
});

describe("expandRef", () => {
  it("expands within a chapter", () => {
    expect(expandRef("Ruth 1:16-17").map((v) => v.verse)).toEqual([16, 17]);
  });
  it("crosses chapter boundaries using real verse counts", () => {
    const vs = expandRef("Ruth 1:21-2:2");
    expect(vs.map((v) => `${v.chapter}:${v.verse}`)).toEqual([
      "1:21",
      "1:22",
      "2:1",
      "2:2",
    ]);
  });
  it("crosses book boundaries", () => {
    const vs = expandRef("Mal 4:6-Matt 1:1");
    expect(vs.map((v) => `${v.book}.${v.chapter}.${v.verse}`)).toEqual([
      "Mal.4.6",
      "Matt.1.1",
    ]);
  });
  it("covers a whole book", () => {
    expect(expandRef("Ruth")).toHaveLength(85);
  });
});

describe("formatRef", () => {
  it.each([
    ["ruth 1:16-17", "Ruth 1:16–17"],
    ["Gen 12:1-3; 15:5", "Genesis 12:1–3; 15:5"],
    ["Matt 5:3, 5", "Matthew 5:3, 5"],
    ["1 Cor 13", "1 Corinthians 13"],
    ["Jude 3", "Jude 3"],
    ["Ps 23", "Psalms 23"],
    ["Ruth 1:21-2:2", "Ruth 1:21–2:2"],
    ["Gen 1-2", "Genesis 1–2"],
    ["Rom 8:28; 1 Cor 13:4", "Romans 8:28; 1 Corinthians 13:4"],
  ])("%s → %s", (input, out) => {
    expect(formatRef(input)).toBe(out);
  });
});

describe("chapterLabel", () => {
  it("names the chapter or chapters a passage opens in", () => {
    expect(chapterLabel("Num 22:1-41")).toBe("Numbers 22");
    expect(chapterLabel("Gen 11:27-12:9")).toBe("Genesis 11–12");
    expect(chapterLabel("Jude 3")).toBe("Jude");
    expect(chapterLabel("Ruth 1:16-17; 4:13")).toBe("Ruth 1");
    expect(chapterLabel("not a ref")).toBeUndefined();
  });
});
