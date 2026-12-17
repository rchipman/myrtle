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

/**
 * A passage's address in the reader, with the passage marked
 * (`#passage-16-18`, read by PassageMark): the chapter it starts in, from its
 * first verse to its last in that chapter. A whole chapter, or a passage that
 * runs on into the next, marks to the chapter's end.
 */
export function passageLink(ref: string) {
  const to = verseLink(ref);
  if (!to) return undefined;
  const m = /\s(\d+)(?::(\d+))?(?:[-\u2013](\d+)(:\d+)?)?/.exec(ref);
  const whole = !m?.[2];
  const from = whole ? 1 : Number(m?.[2]);
  const end = whole || m?.[4] ? 999 : Number(m?.[3] ?? from);
  return {
    href: `${to.href.replace(/#.*$/, "")}#passage-${from}-${end}`,
    book: to.book,
  };
}
