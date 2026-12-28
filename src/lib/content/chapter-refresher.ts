/**
 * "Need a refresher?" above a chapter's Bible text (chapter-refresher, Rob
 * 2026-12-28): what happened just before, from the previous chapter's own
 * summary. It never says anything about the chapter being opened.
 */
import "server-only";
import type { BookInfo } from "@/lib/bible/books";
import { bookSlug } from "@/lib/bible/books";
import { curl } from "@/lib/curly";
import { chapterQuiz } from "./site-content";

/** Books whose chapters stand alone: the one before doesn't lead into the next. */
const STANDS_ALONE = new Set(["Ps", "Prov"]);

export type ChapterRefresher = {
  /** "Genesis 21" */
  from: string;
  summary: string;
};

/** Undefined for a book's first chapter, and anywhere in Psalms or Proverbs. */
export function chapterRefresher(
  book: BookInfo,
  chapter: number,
): ChapterRefresher | undefined {
  if (chapter < 2 || STANDS_ALONE.has(book.osis)) return undefined;
  const summary = chapterQuiz(bookSlug(book), chapter - 1)?.summary;
  return summary
    ? { from: `${book.name} ${chapter - 1}`, summary: curl(summary) }
    : undefined;
}
