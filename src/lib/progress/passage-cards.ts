/**
 * Collecting idea cards while reading the Bible itself (Rob, 2026-12-07;
 * docs/plans/card-collection.md): a key idea's card is "ready" once every
 * chapter of its own book that its passages cover is finished, and it is not
 * collected yet. Worked out from chapter records and the idea's passages; no
 * new storage. Collecting still means reading the idea and answering every
 * question right: this only says when to offer it.
 */
import type { ProgressState } from "./model";
import { chaptersRead } from "./rules";

/** A key idea with a card, and the chapters of its own book its passages cover. */
export type PassageCard = {
  idea: string;
  title: string;
  /** In order; never empty (an idea with none is never offered). */
  chapters: number[];
};

/** Cards whose chapters are all finished, not yet collected, in the book's order. */
export function readyCards(
  state: ProgressState,
  book: string,
  cards: PassageCard[],
  collected: ReadonlySet<string>,
): PassageCard[] {
  const done = chaptersRead(state).get(book) ?? new Set<number>();
  return cards.filter(
    (c) =>
      !collected.has(c.idea) &&
      c.chapters.length > 0 &&
      c.chapters.every((n) => done.has(n)),
  );
}

/**
 * The cards a chapter just finished makes ready: it is one of their
 * chapters and the rest are finished too (read out of order, the last one
 * finished is the one that offers it).
 */
export function cardsReadyAfter(
  state: ProgressState,
  book: string,
  chapter: number,
  cards: PassageCard[],
  collected: ReadonlySet<string>,
): PassageCard[] {
  return readyCards(state, book, cards, collected).filter((c) =>
    c.chapters.includes(chapter),
  );
}
