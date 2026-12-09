import { BOOKS } from "@/lib/bible/books";

/**
 * Each spine's sketched binding on the Read shelf (Rob, 2026-12-07): dark
 * leather for a written book, pale linen for the rest, three of each in
 * /art/covers/sketch/spines/ (Gemini Flash, AI-assisted sketches). A book
 * always gets the same one, and neighbours differ. Shared by the shelf
 * (components/myrtle/bookshelf.tsx) and the Generated art page.
 */
const SKETCH_ORDER = [0, 2, 1, 2, 0, 1];

/** The binding for a book: "dark-1" to "dark-3" or "pale-1" to "pale-3". */
export function spineArt(osis: string, written: boolean) {
  const i = BOOKS.findIndex((x) => x.osis === osis);
  return `${written ? "dark" : "pale"}-${SKETCH_ORDER[i % 6] + 1}`;
}
