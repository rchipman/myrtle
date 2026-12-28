import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { BOOKS, BOOK_BY_OSIS, bookSlug } from "@/lib/bible/books";
import { curl } from "@/lib/curly";
import { chapterRefresher } from "./chapter-refresher";
import { chapterQuiz } from "./site-content";

const at = (osis: string, chapter: number) =>
  chapterRefresher(BOOK_BY_OSIS.get(osis)!, chapter);

const summaryOf = (book: (typeof BOOKS)[number], chapter: number) =>
  curl(chapterQuiz(bookSlug(book), chapter)!.summary!);

describe("Need a refresher? above a chapter (chapter-refresher)", () => {
  it("tells Genesis 22's reader what happened in Genesis 21", () => {
    expect(at("Gen", 22)).toEqual({
      from: "Genesis 21",
      summary: summaryOf(BOOK_BY_OSIS.get("Gen")!, 21),
    });
  });

  it("is on no book's first chapter, nor in Psalms or Proverbs", () => {
    const without = BOOKS.flatMap((b) =>
      Array.from({ length: b.chapters }, (_, i) => i + 1)
        .filter((c) => !chapterRefresher(b, c))
        .map((c) => `${b.osis} ${c}`),
    );
    const expected = BOOKS.flatMap((b) =>
      Array.from({ length: b.chapters }, (_, i) => i + 1)
        .filter((c) => c === 1 || b.osis === "Ps" || b.osis === "Prov")
        .map((c) => `${b.osis} ${c}`),
    );
    expect(without).toEqual(expected);
  });

  it("never shows the chapter's own summary", () => {
    for (const b of BOOKS)
      for (let c = 2; c <= b.chapters; c++) {
        const r = chapterRefresher(b, c);
        if (!r) continue;
        expect(r.from).toBe(`${b.name} ${c - 1}`);
        expect(r.summary, `${b.osis} ${c}`).not.toBe(summaryOf(b, c));
      }
  });
});
