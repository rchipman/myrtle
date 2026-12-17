"use client";

import Link from "@/components/myrtle/link";
import { useProgress } from "@/lib/progress/hooks";
import { collectedCards, type CatalogBook } from "@/lib/progress/rules";

/**
 * On a Path stop's first panel of an idea: the idea is the book's own, so say
 * which deck and card it is (Rob, 2026-12-17: "From the Genesis deck · Idea 4
 * of 9"). A reader who already holds the card is told so and may skip to the
 * reflection; the quiz stays optional.
 */
export function FromDeck({
  idea,
  bookTitle,
  at,
  of,
  href,
  catalog,
}: {
  idea: string;
  bookTitle: string;
  /** The idea's place in its book's deck, from 1. */
  at: number;
  of: number;
  /** The idea's own page. */
  href: string;
  /** This book alone, with this idea's card. */
  catalog: CatalogBook;
}) {
  const progress = useProgress();
  const held =
    !!progress &&
    collectedCards(progress, { books: [catalog] }).some((c) => c.idea === idea);
  return (
    <p className="mx-auto mb-(--space-4) flex max-w-(--read-measure) flex-wrap items-baseline gap-x-3 gap-y-1 font-ui type-ui-label-s text-ink-muted">
      <Link href={href} className="link-underline hover:text-ink">
        From the {bookTitle} deck · Idea {at} of {of}
      </Link>
      {held && (
        <span className="text-ink">
          You have this card
          <span aria-hidden> · </span>
          <a href="#reflect" className="link-underline hover:text-ink">
            Skip to the reflection
          </a>
        </span>
      )}
    </p>
  );
}
