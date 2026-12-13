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

/** A book's leather, from its spine's binding so the cover and the shelf agree: light, body and shade. */
export const COVER_TONE: Record<string, [string, string, string]> = {
  "dark-1": ["#4b3b2d", "#32261c", "#1d1510"],
  "dark-2": ["#7d3527", "#5a221a", "#38140e"],
  "dark-3": ["#5b5739", "#413e28", "#282618"],
};
