import { describe, expect, it } from "vitest";
import { textNoteAt, textNoteFor } from "./text-notes";

describe("text notes", () => {
  it("marks a note's first verse in each chapter it spans", () => {
    const v = (chapter: number, verse: number) => ({
      book: "John",
      chapter,
      verse,
    });
    expect(textNoteAt("BSB", v(7, 53))).toMatch(/woman caught in adultery/);
    expect(textNoteAt("BSB", v(8, 1))).toMatch(/woman caught in adultery/);
    expect(textNoteAt("BSB", v(8, 2))).toBeUndefined();
  });

  it("keeps KJV-only notes to the KJV", () => {
    const v = { book: "Acts", chapter: 8, verse: 37 };
    expect(textNoteAt("KJV", v)).toMatch(/missing from most early copies/);
    expect(textNoteAt("BSB", v)).toBeUndefined();
  });

  it("gives a quote the note of any verse it takes in", () => {
    expect(textNoteFor("BSB", "John 8:7")).toMatch(/adultery/);
    expect(textNoteFor("KJV", "1 John 5:6-8")).toMatch(/Holy Ghost/);
    expect(textNoteFor("BSB", "1 John 5:6-8")).toBeUndefined();
    expect(textNoteFor("BSB", "John 3:16")).toBeUndefined();
    expect(textNoteFor("BSB", "not a reference")).toBeUndefined();
  });
});
