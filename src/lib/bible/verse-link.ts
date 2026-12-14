import { bibleHref } from "./bible-href";
import { BOOKS, type BookInfo } from "./books";

// The browser's way to link a quoted verse: a look-up over the book names, so
// a verse link does not ship the full reference parser (about 150 KB) to every
// page. It reads what quotes carry: "Genesis 1:31", "Gen 1:31", "1 Samuel 3",
// "Song of Songs 2:1-4". Anything else gives no link. verse-link.test.ts holds
// it to the parser over every quote in content/.

const key = (s: string) => s.toLowerCase().replace(/[\s.]/g, "");

const BY_KEY = new Map<string, BookInfo>();
for (const b of BOOKS) {
  for (const k of [b.osis, b.name, b.bsb]) BY_KEY.set(key(k), b);
}

/**
 * Where a quoted verse sits in the reader, landing on its first verse
 * (/bible/gen/1#bsb-v31), and the book's name for the link: "Go to Genesis".
 */
export function verseLink(ref: string) {
  const m = /^\s*(.+?)\s+(\d+)(?::(\d+))?\b/.exec(ref);
  const book = m && BY_KEY.get(key(m[1]));
  if (!m || !book) return undefined;
  const chapter = Number(m[2]);
  // One-chapter books are cited "Jude 3": the number is the verse.
  const [ch, verse] =
    book.chapters === 1 && !m[3] ? [1, chapter] : [chapter, Number(m[3] ?? 1)];
  if (ch < 1 || ch > book.chapters) return undefined;
  return { href: `${bibleHref(book.osis, ch)}#bsb-v${verse}`, book: book.name };
}
