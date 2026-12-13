/**
 * The text by the numbers (Rob, 2026-12-07: "what metrics about the text
 * itself would be interesting"): counted from the BSB we already hold, when
 * the page is built. Nothing here is interpretation; the page says how each
 * number is made.
 */
import "server-only";
import { BOOKS, BOOK_BY_OSIS } from "./books";
import { getChapter } from "./text";
import {
  bibleStats as wholeFrom,
  bookStats as fromCounts,
  countText,
  type BibleStats,
  type BookStats,
  type Counts,
} from "./stats-core";

export type { BibleStats, BookStats };

let bible: Map<string, Counts> | undefined;

/** Every book's counts, read once per process. */
function allCounts() {
  if (!bible) {
    bible = new Map();
    for (const b of BOOKS) {
      const chapters = Array.from({ length: b.chapters }, (_, i) =>
        getChapter("BSB", b.osis, i + 1),
      );
      bible.set(b.osis, countText(chapters));
    }
  }
  return bible;
}

export function bookStats(osis: string): BookStats | undefined {
  if (!BOOK_BY_OSIS.has(osis)) return undefined;
  return fromCounts(osis, allCounts());
}

/** The whole Bible by the numbers, for the Read page. */
export function bibleStats(): BibleStats {
  return wholeFrom(allCounts());
}
