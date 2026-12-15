import "server-only";
import type { EraId } from "@/lib/story";
import GLASS from "../../../content/art/card-back-glass.json";
import { bookArt } from "@/lib/book-art";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import { cardFaces, visibleBooks } from "./site-content";

/** What a book's card back shows (components/myrtle/card-back.tsx). */
export type CardBackView = {
  book: string;
  name: string;
  /** The book's era (its storyPlace), whose mark sits in the diamond. */
  era?: EraId;
  /** The diamond's glass, picked from the painting's brightness behind it
   * (scripts/art/card-back-glass.ts): smoke on bright, frost on dark. */
  glass: "smoke" | "frost";
  /** The book's painting, full-bleed; focus as percentages. */
  painting?: { src: string; focus: [number, number] };
};

/**
 * A book's card back (Rob, 2026-12-10): its painting (the clothed swap when
 * it has one), its era and glass. No cast
 * or name on the card (Rob, 2026-12-15). No new art.
 */
export function cardBack(bookId: string): CardBackView {
  const book = visibleBooks().find((b) => b.id === bookId);
  const name = book
    ? (BOOK_BY_OSIS.get(book.osis)?.name ?? book.title)
    : bookId;
  const img = bookArt(bookId, "hero")?.image;
  const pic = img?.swap ?? img;
  return {
    book: bookId,
    name,
    era: book?.storyPlace as EraId | undefined,
    glass: (GLASS as Record<string, "smoke" | "frost">)[bookId] ?? "smoke",
    painting: pic && {
      src: pic.src,
      focus: [
        ((pic.focus ?? img?.focus)?.[0] ?? 0.5) * 100,
        ((pic.focus ?? img?.focus)?.[1] ?? 0.5) * 100,
      ],
    },
  };
}

/** One card on a path step, for the home path card: its face once earned, its back until then. */
export type PathDeckCard = {
  idea: string;
  title: string;
  image?: string;
  back: CardBackView;
};

/**
 * Every card on the path, by session id, with the face's title and picture and
 * the book's back.
 */
export function pathDeck(
  sessions: { id: string; cards: { idea: string }[] }[],
): Record<string, PathDeckCard[]> {
  const faces = new Map(cardFaces().map((f) => [f.idea, f]));
  const backs = new Map<string, CardBackView>();
  const backOf = (book: string) => {
    if (!backs.has(book)) backs.set(book, cardBack(book));
    return backs.get(book)!;
  };
  return Object.fromEntries(
    sessions.map((s) => [
      s.id,
      s.cards.flatMap((c) => {
        const f = faces.get(c.idea);
        return f
          ? [
              {
                idea: c.idea,
                title: f.title,
                image: f.image?.src,
                back: backOf(f.book),
              },
            ]
          : [];
      }),
    ]),
  );
}
