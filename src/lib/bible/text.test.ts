import { describe, expect, it } from "vitest";
import { BOOKS } from "./books";
import {
  findQuoteMismatch,
  getChapter,
  getVerse,
  passageText,
} from "./text-core";
import bsbIndex from "../../../data/bible/bsb/index.json";
import kjvIndex from "../../../data/bible/kjv/index.json";

describe("imported Bible text", () => {
  it("has every book and chapter, with matching versification in BSB and KJV", () => {
    for (const idx of [bsbIndex, kjvIndex]) {
      expect(idx.verses).toBe(31102);
      for (const b of BOOKS)
        expect((idx.chapters as Record<string, number[]>)[b.osis]).toHaveLength(
          b.chapters,
        );
    }
    expect(bsbIndex.chapters).toEqual(kjvIndex.chapters);
  });

  it("reads verses verbatim", () => {
    expect(getVerse("BSB", { book: "John", chapter: 11, verse: 35 }).text).toBe(
      "Jesus wept.",
    );
    expect(getVerse("KJV", { book: "Gen", chapter: 1, verse: 1 }).text).toBe(
      "In the beginning God created the heaven and the earth.",
    );
  });

  it("keeps BSB omissions as placeholders so numbering lines up", () => {
    expect(getVerse("BSB", { book: "Matt", chapter: 17, verse: 21 })).toEqual({
      v: 21,
      text: "",
      omitted: true,
    });
    expect(
      getVerse("KJV", { book: "Matt", chapter: 17, verse: 21 }).text,
    ).toMatch(/^Howbeit this kind/);
  });

  it("keeps KJV psalm titles out of verse text", () => {
    expect(getChapter("KJV", "Ps", 3).title).toBe(
      "A Psalm of David, when he fled from Absalom his son.",
    );
    expect(getVerse("KJV", { book: "Ps", chapter: 3, verse: 1 }).text).toMatch(
      /^LORD, how are they increased/,
    );
  });

  it("joins passages across verses", () => {
    expect(passageText("BSB", "Ruth 1:16-17")).toMatch(
      /your God will be my God\. Where you die, I will die/,
    );
  });
});

describe("findQuoteMismatch", () => {
  it("accepts verbatim quotes, including excerpts and ellipses", () => {
    expect(findQuoteMismatch("BSB", "John 11:35", "Jesus wept.")).toBeNull();
    expect(
      findQuoteMismatch("BSB", "Ruth 1:16", "wherever you go, I will go"),
    ).toBeNull();
    expect(
      findQuoteMismatch(
        "KJV",
        "Ruth 1:16",
        "Intreat me not to leave thee … thy people shall be my people",
      ),
    ).toBeNull();
  });
  it("rejects paraphrase, wrong translation and out-of-order pieces", () => {
    expect(
      findQuoteMismatch("BSB", "Ruth 1:16", "wherever you go, I will follow"),
    ).toBe("wherever you go, I will follow");
    expect(findQuoteMismatch("BSB", "Ruth 1:16", "whither thou goest")).toBe(
      "whither thou goest",
    );
    expect(
      findQuoteMismatch(
        "BSB",
        "Ruth 1:16",
        "your God will be my God … wherever you go",
      ),
    ).toBe("wherever you go");
    expect(findQuoteMismatch("BSB", "Ruth 9:1", "x")).toMatch(
      /not a valid reference/,
    );
  });
});
