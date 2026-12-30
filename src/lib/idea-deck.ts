import type { KeyIdea } from "./content/schema";
import { curl } from "./curly";
import { slideReadKey } from "./progress/slide-reads";

/** What a paragraph past the idea itself is headed until it has its own title. */
export const MORE_TO_KNOW = "More to know";

/**
 * The title of each page of the idea's words, in order, so none is bare
 * (idea-slide-titles; Rob, 2026-12-29: "this slide has no title"): the first
 * by the idea's own title, as a Path's cards are, then its `heads`, then its
 * `deeperHeads`.
 */
export const readingTitles = (
  idea: Pick<KeyIdea, "title" | "body" | "heads" | "deeper" | "deeperHeads">,
): string[] =>
  [
    ...idea.body.map((_, i) => (i > 0 && idea.heads?.[i - 1]) || idea.title),
    ...idea.deeper.map((_, i) => idea.deeperHeads?.[i] ?? MORE_TO_KNOW),
  ].map(curl);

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
