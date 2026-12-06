import { BOOKS, BOOK_BY_OSIS } from "./books";
import { parseRef } from "./reference";

/** A chapter's address in the reader: /bible/gen/1. */
export const bibleHref = (osis: string, chapter: number) =>
  `/bible/${osis.toLowerCase()}/${chapter}`;

/** The book a reader URL names ("gen" → Genesis), if any. */
export const bookFromSlug = (slug: string) =>
  BOOKS.find((b) => b.osis.toLowerCase() === slug.toLowerCase());

/** The chapters before and after, across book boundaries. */
export function neighbours(osis: string, chapter: number) {
  const i = BOOKS.findIndex((b) => b.osis === osis);
  const book = BOOK_BY_OSIS.get(osis)!;
  const prev =
    chapter > 1
      ? { osis, chapter: chapter - 1 }
      : i > 0
        ? { osis: BOOKS[i - 1].osis, chapter: BOOKS[i - 1].chapters }
        : undefined;
  const next =
    chapter < book.chapters
      ? { osis, chapter: chapter + 1 }
      : i < BOOKS.length - 1
        ? { osis: BOOKS[i + 1].osis, chapter: 1 }
        : undefined;
  return { prev, next };
}

/**
 * Where a quoted verse sits in the reader, landing on its first verse
 * (/bible/gen/1#bsb-v31), and the book's name for the link: "Go to Genesis".
 */
export function verseHref(ref: string) {
  const start = parseRef(ref)?.ranges[0]?.start;
  const book = start && BOOK_BY_OSIS.get(start.book);
  if (!start || !book) return undefined;
  return {
    href: `${bibleHref(start.book, start.chapter)}#bsb-v${start.verse}`,
    book: book.name,
  };
}
