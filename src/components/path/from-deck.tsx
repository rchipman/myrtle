"use client";

import Link from "@/components/myrtle/link";
import { MetaBar } from "@/components/myrtle/meta-bar";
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
  const mine = progress ? collectedCards(progress, { books: [catalog] }) : [];
  const held = mine.some((c) => c.idea === idea);
  const total = catalog.cards?.length ?? of;
  return (
    <div className="mb-(--space-4) font-ui type-ui-label-s text-ink-muted">
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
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
      {/* Always drawn, so the line holds its place while progress loads. */}
      <div className="mt-1.5 flex items-center gap-3">
        <MetaBar value={mine.length} max={total} className="mt-0 w-32" />
        <span className="tabular-nums">
          {mine.length} of {total} cards collected
        </span>
      </div>
    </div>
  );
}
