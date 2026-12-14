/**
 * One book's deck for the client (/api/cards/[book]): its card back and, for
 * each card, the verse heard aloud and in the other translation. Kept out of
 * the faces themselves so My Journey loads them only for the books on screen
 * (all of them at once came to about 2 MB).
 */
import "server-only";
import type { FaceExtras } from "@/components/progress/card-face";
import { cardBack, type CardBackView } from "./card-back";
import { quoteExtras } from "./quote-listen";
import { cardFaces } from "./site-content";

export type DeckView = {
  back: CardBackView;
  /** By idea id. */
  extras: Record<string, FaceExtras>;
  /** Every card's idea id, in order: the deck's size. */
  ideas: string[];
};

/** Every book (or Beyond era) that has cards. */
export function deckBooks(): string[] {
  return [...new Set(cardFaces().map((f) => f.book))];
}

export function deckView(book: string): DeckView | undefined {
  const faces = cardFaces().filter((f) => f.book === book);
  if (faces.length === 0) return undefined;
  const extras: Record<string, FaceExtras> = {};
  for (const f of faces) {
    if (!f.verse.ref) continue;
    const x = quoteExtras({
      ref: f.verse.ref,
      translation: f.translation,
      text: f.verse.text,
    });
    if (x.listen || x.alt)
      extras[f.idea] = {
        ...(x.listen && { listen: x.listen }),
        ...(x.alt && { alt: x.alt }),
      };
  }
  return { back: cardBack(book), extras, ideas: faces.map((f) => f.idea) };
}
