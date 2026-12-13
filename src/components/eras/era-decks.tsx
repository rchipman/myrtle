"use client";

import Link from "@/components/myrtle/link";
import { Deck, type DeckArt } from "@/components/myrtle/deck";
import { MetaBar } from "@/components/myrtle/meta-bar";
import { useProgress } from "@/lib/progress/hooks";
import { bookSide } from "@/lib/progress/model";

export type EraDeck = {
  id: string;
  title: string;
  href: string;
  /** The book's key ideas set in this era, in order. */
  ideas: Array<{ id: string; title: string; href: string }>;
  art?: DeckArt;
};

/**
 * An era's key ideas as each book's deck of cards (Rob, 2026-12-08), as on
 * the Journey: a deck comes into colour as its cards are read. Under it, the
 * next card to read.
 */
export function EraDecks({ decks }: { decks: EraDeck[] }) {
  const progress = useProgress();
  const read = new Set(
    progress ? bookSide(progress).reads.map((r) => r.idea) : [],
  );
  return (
    <ul className="mt-(--space-4) grid grid-cols-1 gap-x-(--space-5) gap-y-(--space-6) sm:grid-cols-2 lg:grid-cols-4">
      {decks.map((d) => {
        const n = d.ideas.filter((i) => read.has(i.id)).length;
        const next = d.ideas.find((i) => !read.has(i.id)) ?? d.ideas[0];
        return (
          <li key={d.id}>
            <Link
              href={next.href}
              className="group flex items-center gap-(--space-3) rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
            >
              <Deck
                name={d.title}
                art={d.art}
                share={n / d.ideas.length}
                className="transition motion-safe:group-hover:-translate-y-0.5"
              />
              <span className="min-w-0">
                <span className="block font-read text-read-1 leading-read-tight font-medium text-ink group-hover:underline group-hover:decoration-rule-strong group-hover:underline-offset-4">
                  {d.title}
                </span>
                <span className="mt-1 block type-ui-caption text-ink-muted tabular-nums">
                  {n > 0
                    ? `${n} of ${d.ideas.length} cards read`
                    : `${d.ideas.length} ${d.ideas.length === 1 ? "card" : "cards"}`}
                </span>
                {n > 0 && <MetaBar value={n} max={d.ideas.length} />}
                <span className="mt-(--space-2) block font-read text-read--1 leading-snug text-ink-muted italic">
                  {n > 0 && n < d.ideas.length ? "Next" : "Begins with"} &ldquo;
                  {next.title}&rdquo;
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
