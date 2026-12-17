import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { passageText } from "@/lib/bible/text-core";
import {
  passageQuote,
  quoteExtras,
  readingQuote,
  verseNumbers,
} from "./quote-listen";

describe("verse numbers on quotes", () => {
  it("numbers a quote of three verses, in BSB and KJV", () => {
    const text = passageText("BSB", "Gen 1:1-3");
    const x = quoteExtras({ ref: "Gen 1:1-3", translation: "BSB", text });
    expect(x.numbers?.map((m) => m.n)).toEqual([1, 2, 3]);
    expect(x.numbers?.[0].at).toBe(0);
    expect(x.alt?.numbers?.map((m) => m.n)).toEqual([1, 2, 3]);
    expect(passageQuote("Gen 1:1-3")?.numbers).toEqual(x.numbers);
  });

  it("leaves a single verse unnumbered", () => {
    const text = passageText("BSB", "Gen 1:1");
    const x = quoteExtras({ ref: "Gen 1:1", translation: "BSB", text });
    expect(x.numbers).toBeUndefined();
    expect(x.alt?.numbers).toBeUndefined();
  });

  it("numbers only the verses that begin inside an excerpt", () => {
    const full = passageText("BSB", "Gen 1:1-4");
    const from = full.indexOf(passageText("BSB", "Gen 1:2"));
    const cut = full.slice(from + 10); // starts mid verse 2
    expect(verseNumbers("BSB", "Gen 1:1-4", cut)?.map((m) => m.n)).toEqual([
      3, 4,
    ]);
    // only one verse begins inside: no numbers
    const one = full.slice(
      from + 10,
      full.indexOf(passageText("BSB", "Gen 1:4")),
    );
    expect(verseNumbers("BSB", "Gen 1:1-4", one)).toBeUndefined();
  });
});

describe("Where to read passages", () => {
  it("carries Listen, both translations and chapter-aware numbers", () => {
    const q = readingQuote("Judg 4", "Judges 4");
    expect(q?.ref).toBe("Judges 4");
    expect(q?.listen).toBeDefined();
    expect(q?.alt?.translation).toBe("KJV");
    expect(q?.numbers?.length).toBe(24);
    expect((q?.numbers?.[0] as { label?: string }).label).toBe("1");
  });

  it("labels the verse where the chapter changes", () => {
    const q = readingQuote("Gen 1:31-2:2", "Genesis 1:31-2:2");
    expect(q?.numbers?.map((m) => (m as { label?: string }).label)).toEqual([
      "31",
      "2:1",
      "2",
    ]);
  });
});

describe("Where to read gaps", () => {
  it("starts a new paragraph where two ranges meet", () => {
    const q = readingQuote("1Kgs 5:13-18; 9:15-23", "x");
    expect(q?.headings?.some((h) => h.text === "" && h.at > 0)).toBe(true);
  });
});
