/**
 * Pure helpers behind the reading view (/read). No I/O: they take already-loaded
 * content, so they are unit-tested and nothing in here is specific to one book.
 */
import { bookIndex } from "@/lib/bible/books";
import { stripEmphasis } from "@/lib/emphasis";
import { GENRES } from "./enums";
import type { Book, Claim, KeyIdea } from "./schema";

export type Genre = (typeof GENRES)[number];

export const GENRE_LABEL: Record<Genre, string> = {
  law: "Law",
  history: "History",
  wisdom: "Wisdom",
  prophets: "Prophets",
  "gospels-acts": "Gospels & Acts",
  letters: "Letters",
  apocalypse: "Apocalypse",
};

/** Where each genre starts in the canon: every book up to the next start belongs to it. */
const GENRE_STARTS: ReadonlyArray<[osis: string, genre: Genre]> = [
  ["Gen", "law"],
  ["Josh", "history"],
  ["Job", "wisdom"],
  ["Isa", "prophets"],
  ["Matt", "gospels-acts"],
  ["Rom", "letters"],
  ["Rev", "apocalypse"],
];

/** The shelf genre of any of the 66 books, written in Myrtle or not. */
export function canonGenre(osis: string): Genre {
  const i = bookIndex(osis);
  let genre: Genre = "law";
  for (const [start, g] of GENRE_STARTS) if (i >= bookIndex(start)) genre = g;
  return genre;
}

/**
 * A spine's size on the Read shelf, in rem: taller and thicker for longer
 * books (by chapters, on a square-root scale so Psalms doesn't dwarf Jude).
 */
export function spineSize(chapters: number): { height: number; width: number } {
  const t = Math.sqrt(Math.min(Math.max(chapters, 1), 150) / 150);
  const round = (n: number) => Math.round(n * 100) / 100;
  return { height: round(9.5 + t * 5.5), width: round(2.25 + t * 1.5) };
}

/** Books in canonical (Bible) order. */
export function canonicalOrder<T extends Pick<Book, "osis">>(books: T[]): T[] {
  return [...books].sort((a, b) => bookIndex(a.osis) - bookIndex(b.osis));
}

/** Genres in spec order, each with its books in canonical order; empty genres are dropped. */
export function groupByGenre<T extends Pick<Book, "osis" | "genre">>(
  books: T[],
): Array<{ genre: Genre; label: string; books: T[] }> {
  const ordered = canonicalOrder(books);
  return GENRES.map((genre) => ({
    genre,
    label: GENRE_LABEL[genre],
    books: ordered.filter((b) => b.genre === genre),
  })).filter((g) => g.books.length > 0);
}

/**
 * A book's ideas in reading order: by arc position in the book, then by `order`.
 * Ideas pointing at an unknown arc sort last rather than disappearing.
 */
export function ideasInReadingOrder<
  I extends Pick<KeyIdea, "arc" | "order" | "id">,
>(book: Pick<Book, "arcs">, ideas: I[]): I[] {
  const arcPos = (id: string) => {
    const i = book.arcs.findIndex((a) => a.id === id);
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };
  return [...ideas].sort(
    (a, b) =>
      arcPos(a.arc) - arcPos(b.arc) ||
      a.order - b.order ||
      a.id.localeCompare(b.id),
  );
}

/** The book's arcs, in order, each with its ideas (an arc with no ideas is kept, empty). */
export function arcsWithIdeas<I extends Pick<KeyIdea, "arc" | "order" | "id">>(
  book: Pick<Book, "arcs">,
  ideas: I[],
) {
  const ordered = ideasInReadingOrder(book, ideas);
  return book.arcs.map((arc) => ({
    arc,
    ideas: ordered.filter((i) => i.arc === arc.id),
  }));
}

/** Previous and next item around `id` in an ordered list. */
export function neighbours<T extends { id: string }>(list: T[], id: string) {
  const at = list.findIndex((x) => x.id === id);
  return {
    prev: at > 0 ? list[at - 1] : undefined,
    next: at >= 0 && at < list.length - 1 ? list[at + 1] : undefined,
  };
}

/** The first sentence of a paragraph, for card teasers, without `**` emphasis markers. Clipped at a word if still too long. */
export function teaser(marked: string, max = 160): string {
  const text = stripEmphasis(marked);
  const first = text.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] ?? text;
  if (first.length <= max) return first;
  return first.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

/** Ids of every source a set of claims cites, including those cited by debated positions. */
export function claimSourceIds(claims: Claim[]): string[] {
  const ids = new Set<string>();
  for (const c of claims) {
    c.sources.forEach((s) => ids.add(s));
    c.positions.forEach((p) => p.sources.forEach((s) => ids.add(s)));
  }
  return [...ids];
}
