"use client";
/**
 * "2 cards ready from chapters you've read" (Rob, 2026-12-07; docs/plans/
 * card-collection.md): key ideas whose chapters the reader has finished in
 * the Bible reader but whose cards are not collected yet, so a book read
 * straight through never has to be read again for its cards. Each opens the
 * idea as a card, then its questions. Nothing shows until one is ready.
 */
import Link from "next/link";
import { useProgress } from "@/lib/progress/hooks";
import { collectedCards, type CatalogBook } from "@/lib/progress/rules";
import { readyCards, type PassageCard } from "@/lib/progress/passage-cards";
import { cn } from "@/lib/cn";

export function ReadyCards({
  book,
  cards,
  catalog,
  className,
}: {
  book: string;
  cards: PassageCard[];
  catalog: CatalogBook;
  className?: string;
}) {
  const progress = useProgress();
  if (!progress) return null;
  const got = new Set(
    collectedCards(progress, { books: [catalog] }).map((c) => c.idea),
  );
  const ready = readyCards(progress, book, cards, got);
  if (ready.length === 0) return null;
  return (
    <div
      className={cn(
        "rounded-lg border border-rule px-(--space-4) py-(--space-3) font-ui",
        className,
      )}
    >
      <p className="text-sm text-ink">
        {ready.length === 1
          ? "1 card ready from chapters you've read"
          : `${ready.length} cards ready from chapters you've read`}
      </p>
      <p className="text-xs text-ink-muted">
        Read the idea, then answer its questions to collect the card.
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {ready.map((c) => (
          <li key={c.idea}>
            <Link
              href={`/read/${book}/open/${c.idea}`}
              className="inline-flex min-h-9 items-center rounded-full border border-rule-strong px-3 text-sm text-ink hover:border-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
            >
              {c.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
