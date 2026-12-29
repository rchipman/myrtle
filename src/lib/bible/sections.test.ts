import { describe, expect, it } from "vitest";
import { BOOKS } from "./books";
import { bySection, SECTIONS, sectionOf } from "./sections";

describe("the nine sections", () => {
  it("hold each of the 66 books exactly once, in Bible order", () => {
    expect(SECTIONS.flatMap((s) => s.books.map((b) => b.osis))).toEqual(
      BOOKS.map((b) => b.osis),
    );
  });

  it("are the nine Rob agreed, each within one testament", () => {
    expect(
      SECTIONS.map((s) => [
        s.name,
        s.testament,
        s.books[0].name,
        s.books.at(-1)!.name,
        s.books.length,
        s.chapters,
      ]),
    ).toEqual([
      ["Law", "OT", "Genesis", "Deuteronomy", 5, 187],
      ["Into the Land and the Kings", "OT", "Joshua", "2 Kings", 7, 151],
      ["Chronicles to Esther", "OT", "1 Chronicles", "Esther", 5, 98],
      ["Wisdom", "OT", "Job", "Song of Songs", 5, 243],
      ["Major Prophets", "OT", "Isaiah", "Daniel", 5, 183],
      ["Minor Prophets", "OT", "Hosea", "Malachi", 12, 67],
      ["Gospels and Acts", "NT", "Matthew", "Acts", 5, 117],
      ["Paul’s Letters", "NT", "Romans", "Philemon", 13, 87],
      ["Other Letters and Revelation", "NT", "Hebrews", "Revelation", 9, 56],
    ]);
    for (const s of SECTIONS)
      expect(new Set(s.books.map((b) => b.testament)).size).toBe(1);
  });

  it("place each of the 66 books, and nothing else", () => {
    for (const s of SECTIONS)
      for (const b of s.books) expect(sectionOf(b.osis)).toBe(s.id);
    expect(sectionOf("Rev")).toBe("other-letters");
    expect(sectionOf("1En")).toBeUndefined();
  });

  it("group a list in Bible order, leaving out empty sections and strangers", () => {
    const list = ["Rev", "Ruth", "Gen", "1En", "Josh", "Rom"];
    expect(
      bySection(list, (osis) => osis).map((g) => [g.label, g.books]),
    ).toEqual([
      ["Law", ["Gen"]],
      ["Into the Land and the Kings", ["Ruth", "Josh"]],
      ["Paul’s Letters", ["Rom"]],
      ["Other Letters and Revelation", ["Rev"]],
    ]);
  });
});
