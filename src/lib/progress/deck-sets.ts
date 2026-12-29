/**
 * The deck sets (deck-sets-by-section; Rob, 2026-12-28): one for each section
 * of the Bible, complete when the reader holds every card in every one of its
 * books' decks. No tiers. Worked out from the cards held, so nothing is saved.
 */
import { bookSlug } from "@/lib/bible/books";
import { SECTIONS, type BibleSection } from "@/lib/bible/sections";
import type { Catalog, CollectedCard } from "./rules";

export type SetDeck = { book: string; cards: number; complete: boolean };

export type DeckSet = Pick<BibleSection, "id" | "name" | "testament"> & {
  /** Its books' decks, in Bible order. */
  decks: SetDeck[];
  /** How many of them are complete. */
  complete: number;
  cards: number;
  earned: boolean;
};

/** The nine sets, in Bible order. */
export function deckSets(
  catalog: Pick<Catalog, "books">,
  held: readonly Pick<CollectedCard, "idea">[],
): DeckSet[] {
  const have = new Set(held.map((c) => c.idea));
  // a card with no questions can't be collected (collectedCards)
  const cards = new Map(
    catalog.books.map((b) => [
      b.id,
      (b.cards ?? []).filter((c) => c.questions.length > 0),
    ]),
  );
  return SECTIONS.map(({ id, name, testament, books }) => {
    const decks = books.map((b) => {
      const book = bookSlug(b);
      const deck = cards.get(book) ?? [];
      return {
        book,
        cards: deck.length,
        // a book whose deck isn't out yet holds its set back
        complete: deck.length > 0 && deck.every((c) => have.has(c.idea)),
      };
    });
    const complete = decks.filter((d) => d.complete).length;
    return {
      id,
      name,
      testament,
      decks,
      complete,
      cards: decks.reduce((n, d) => n + d.cards, 0),
      earned: complete === decks.length,
    };
  });
}

export const deckSetsEarned = (sets: readonly DeckSet[]) =>
  sets.filter((s) => s.earned).length;

/** How many cards a set's fan holds. */
export const FAN = 5;

/** Wisdom's fan has Psalms in front, as Rob picked it (mock A). */
const FRONT = "psalms";

/**
 * The decks a set's fan shows, the front one first: the section's first book
 * (Psalms for Wisdom), then its complete decks before the rest. A set still to finish always keeps
 * one unfinished deck in the fan, so it never looks complete.
 */
export function fanDecks({ decks, earned }: DeckSet): SetDeck[] {
  const front = decks.find((d) => d.book === FRONT) ?? decks[0];
  const rest = decks.filter((d) => d !== front);
  const fan = [
    front,
    ...rest.filter((d) => d.complete),
    ...rest.filter((d) => !d.complete),
  ].slice(0, FAN);
  if (!earned && fan.every((d) => d.complete))
    fan[fan.length - 1] = decks.find((d) => !d.complete)!;
  return fan;
}
