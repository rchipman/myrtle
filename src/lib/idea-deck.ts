import { slideReadKey } from "./progress/slide-reads";

/**
 * A key idea's deck, page by page (idea-deck-order; Rob, 2026-12-28: "the
 * idea in full and then a a reinforcement via verses with an invitation to
 * read the entire chapter(s)"): the idea's paragraphs, all its verses on one
 * page, the invitation to read the chapter, then its sources.
 *
 * Each page has an id, which is its place in the address (#verses), and the
 * read mark it leaves. Marks were once numbered by place in the deck, sources
 * included, so the reading and the sources keep the numbers they had and the
 * two pages that came in between have names of their own: a mark a reader
 * already holds still means the page it was given for.
 */
export type DeckPlace = {
  id: string;
  /** The `seen` key that the page was read (slideReadKey). */
  mark: string;
};

export function deckPlaces(
  idea: string,
  {
    reading,
    verses,
    chapter,
    sources,
  }: {
    /** How many paragraphs, a page each. */
    reading: number;
    verses: boolean;
    chapter: boolean;
    sources: boolean;
  },
): DeckPlace[] {
  const page = (n: number) => slideReadKey(idea, "page", n);
  return [
    ...Array.from({ length: reading }, (_, i) => ({
      id: `page-${i + 1}`,
      mark: page(i),
    })),
    ...(verses
      ? [{ id: "verses", mark: slideReadKey(idea, "verses", 0) }]
      : []),
    ...(chapter
      ? [{ id: "chapter", mark: slideReadKey(idea, "chapter", 0) }]
      : []),
    ...(sources ? [{ id: "sources", mark: page(reading) }] : []),
  ];
}

/** The pages (counted from 1) with no read mark yet, in order: the card waits
 * for them all (idea-card-needs-every-card-read). */
export const unreadPages = (
  pages: Pick<DeckPlace, "mark">[],
  seen: Record<string, number>,
): number[] =>
  pages.flatMap((p, i) => (Object.hasOwn(seen, p.mark) ? [] : [i + 1]));
