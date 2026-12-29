"use client";
/**
 * The reader panel's "Key ideas here" (Rob, 2026-12-07; docs/plans/
 * card-collection.md): the chapter's own book's key ideas that have a card,
 * each opening the idea as a card, a page at a time, before its questions
 * (never a cold quiz: the idea can ask about what the chapter doesn't say).
 * Closing the card comes back to the chapter (came-from.tsx). Each shows
 * whether its card is collected, ready (every chapter it covers finished),
 * or which chapters it covers. Below, the setting for the offer at a
 * chapter's end.
 */
import { ideaHref } from "@/lib/idea-href";
import Link from "@/components/myrtle/link";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import {
  OFFER_CARDS_EVENT,
  offerCardsOn,
  setOfferCards,
} from "@/lib/chapter-finish";
import { useProgress } from "@/lib/progress/hooks";
import { collectedCards, type CatalogBook } from "@/lib/progress/rules";
import { readyCards, type PassageCard } from "@/lib/progress/passage-cards";

export type KeyIdeaHere = PassageCard & {
  /** This chapter's verses the idea reads, for the read-along. */
  verses?: number[];
};

/** "Chapter 25", "Chapters 1–7", "Chapters 11, 19, 20". */
export function chapterSpan(c: number[]) {
  if (c.length === 1) return `Chapter ${c[0]}`;
  const run = c.every((n, i) => i === 0 || n === c[i - 1] + 1);
  return `Chapters ${run ? `${c[0]}–${c.at(-1)}` : c.join(", ")}`;
}

export function useOfferCards(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const sync = () => setOn(offerCardsOn());
    sync();
    window.addEventListener(OFFER_CARDS_EVENT, sync);
    return () => window.removeEventListener(OFFER_CARDS_EVENT, sync);
  }, []);
  return [on, setOfferCards];
}

export function KeyIdeasHere({
  book,
  ideas,
  catalog,
}: {
  book: string;
  ideas: KeyIdeaHere[];
  catalog?: CatalogBook;
}) {
  const progress = useProgress();
  const [offer, setOffer] = useOfferCards();
  const got = new Set(
    progress && catalog
      ? collectedCards(progress, { books: [catalog] }).map((c) => c.idea)
      : [],
  );
  const ready = new Set(
    progress ? readyCards(progress, book, ideas, got).map((c) => c.idea) : [],
  );
  return (
    <>
      <ul className="space-y-1">
        {ideas.map((i) => (
          <li
            key={i.idea}
            {...(i.verses?.length && {
              className: "now-verse",
              "data-verses": i.verses.join(" "),
              "data-cue": `idea:${i.idea}`,
            })}
          >
            <Link
              href={ideaHref(book, i.idea)}
              className="-mx-2 flex items-start gap-3 rounded-md px-2 py-1.5 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
            >
              <span className="min-w-0 flex-1">
                <span className="type-ui-body text-ink link-underline">
                  {i.title}
                </span>
                <span className="block type-ui-caption text-ink-muted">
                  {got.has(i.idea)
                    ? "Card collected"
                    : ready.has(i.idea)
                      ? "You've read its chapters: read the idea, then collect the card"
                      : `${chapterSpan(i.chapters)}. Read the idea, then collect the card`}
                </span>
              </span>
              {got.has(i.idea) ? (
                <Check
                  aria-hidden
                  className="mt-1 size-4 shrink-0 text-ink-muted"
                />
              ) : (
                ready.has(i.idea) && (
                  <span className="mt-0.5 shrink-0 rounded-full border border-rule-strong px-2 type-ui-caption text-ink">
                    Ready
                  </span>
                )
              )}
            </Link>
          </li>
        ))}
      </ul>
      <label className="mt-3 flex cursor-pointer items-start gap-2 type-ui-caption text-ink-muted">
        <input
          type="checkbox"
          checked={offer}
          onChange={(e) => setOffer(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-ink"
        />
        <span>
          Offer a card when I finish the chapters an idea covers. Nothing ever
          blocks the next chapter.
        </span>
      </label>
    </>
  );
}
