"use client";

import Link from "@/components/myrtle/link";
import { MetaBar } from "@/components/myrtle/meta-bar";
import { useProgress } from "@/lib/progress/hooks";
import { collectedCards, type CatalogBook } from "@/lib/progress/rules";

/**
 * On a Path stop's idea step, pinned under the progress bar (SessionStep's
 * pin): the idea is the book's own, so say which deck and card it is (Rob,
 * 2026-12-17: "From the Genesis deck · Idea 4 of 9"), with the reader's
 * progress toward the deck on the same line. A reader who already holds the
 * card is told so on the line below and may skip to the reflection; the quiz
 * stays optional.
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
    <div className="font-ui type-ui-label-s text-ink-muted">
      {/* The deck and the reader's progress toward it on one line. */}
      <p className="flex items-center justify-between gap-3">
        {/* On a narrow screen only the deck's name gives way, never the idea's number. */}
        <Link
          href={href}
          className="flex min-w-0 link-underline hover:text-ink"
        >
          <span className="-mb-1 truncate pb-1">From the {bookTitle} deck</span>
          <span className="shrink-0 whitespace-pre">
            {" "}
            · Idea {at} of {of}
          </span>
        </Link>
        {/* Always drawn, so the line holds its place while progress loads;
        the bar fills the space between the deck and the count. */}
        <MetaBar
          value={mine.length}
          max={total}
          className="mt-0 min-w-8 max-w-none flex-1"
        />
        <span className="shrink-0 tabular-nums">
          {mine.length} of {total}
          <span className="max-sm:sr-only"> cards collected</span>
        </span>
      </p>
      {/* Its line is kept when empty, so nothing below shifts card to card. */}
      <p className="mt-1 min-h-[1lh] text-ink">
        {held && (
          <>
            You have this card
            <span aria-hidden> · </span>
            <a href="#reflect" className="link-underline hover:text-ink">
              Skip to the reflection
            </a>
          </>
        )}
      </p>
    </div>
  );
}
