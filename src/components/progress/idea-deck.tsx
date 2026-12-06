"use client";
/**
 * A book's key ideas as its deck, for the opened book's "How to dive in"
 * spread: one small card per idea, in order. A collected card shows its
 * picture in full on a raised face with a gilt edge; an idea read but not yet
 * collected shows its picture faded; one not yet opened is a quiet dashed
 * back. The next idea to read is ringed. Above, how much of the deck is
 * collected. Each card opens its idea in focus reading.
 */
import Image from "next/image";
import Link from "next/link";
import { Check } from "lucide-react";
import type { CardImage } from "@/lib/idea-cards";
import { useProgress } from "@/lib/progress/hooks";
import { collectedCards, type CatalogBook } from "@/lib/progress/rules";
import { cn } from "@/lib/cn";

export type DeckIdea = { id: string; title: string; image?: CardImage };

export function IdeaDeck({
  book,
  ideas,
  catalog,
}: {
  book: string;
  ideas: DeckIdea[];
  catalog?: CatalogBook;
}) {
  const progress = useProgress();
  // The book's own reads: a read inside a Path session counts for the session.
  const read = new Set(
    progress?.reads.filter((r) => !r.session).map((r) => r.idea),
  );
  const got = new Set(
    progress && catalog
      ? collectedCards(progress, { books: [catalog] }).map((c) => c.idea)
      : [],
  );
  const collectable = new Set(catalog?.cards?.map((c) => c.idea));
  const total = ideas.filter((i) => collectable.has(i.id)).length;
  const have = ideas.filter((i) => got.has(i.id)).length;
  const next = ideas.find((i) => !read.has(i.id));

  return (
    <div>
      {total > 0 && (
        <div className="font-ui">
          <p className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-ink">
              {have === 0
                ? `${total} ${total === 1 ? "card" : "cards"} to collect`
                : have === total
                  ? `Every card collected: ${have} of ${total}`
                  : `${have} of ${total} cards collected`}
            </span>
            {read.size > 0 && (
              <span className="text-xs text-ink-muted">
                {ideas.filter((i) => read.has(i.id)).length} of {ideas.length}{" "}
                read
              </span>
            )}
          </p>
          <div
            aria-hidden
            className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/10"
          >
            <div
              className="h-full rounded-full bg-ink transition-[width] duration-500"
              style={{ width: `${(have / total) * 100}%` }}
            />
          </div>
        </div>
      )}
      <ol className="mt-(--space-4) grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-(--space-2)">
        {ideas.map((idea, i) => {
          const state = got.has(idea.id)
            ? "collected"
            : read.has(idea.id)
              ? "read"
              : "new";
          const isNext = idea.id === next?.id && progress !== null;
          return (
            <li key={idea.id}>
              <Link
                href={`/read/${book}/open/${idea.id}`}
                title={idea.title}
                className={cn(
                  "group relative flex aspect-[3/4] flex-col items-center rounded-md border p-1.5 text-center transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:hover:-translate-y-0.5",
                  state === "collected" &&
                    "border-[color-mix(in_srgb,var(--gilt)_70%,var(--rule))] bg-surface-raised shadow-raised hover:shadow-lift",
                  state === "read" &&
                    "border-rule-strong bg-surface-raised/60 hover:border-ink",
                  state === "new" &&
                    "border-dashed border-rule-strong bg-surface-sunken/40 hover:border-ink",
                  isNext && "ring-2 ring-ink ring-offset-2 ring-offset-page",
                )}
              >
                <span className="relative flex w-full flex-1 items-center justify-center">
                  {idea.image && state !== "new" ? (
                    <span className="relative size-14">
                      <Image
                        src={idea.image.src}
                        alt=""
                        fill
                        sizes="56px"
                        className={cn(
                          "object-cover",
                          state === "read" && "opacity-40 grayscale",
                        )}
                        style={{
                          maskImage:
                            "radial-gradient(closest-side, #000 72%, transparent 100%)",
                        }}
                      />
                    </span>
                  ) : (
                    <span className="font-read text-read-2 text-ink-muted/70 tabular-nums">
                      {i + 1}
                    </span>
                  )}
                  {state === "collected" && (
                    <span className="absolute top-0 right-0 inline-flex size-4 items-center justify-center rounded-full bg-ink text-on-ink">
                      <Check aria-hidden className="size-3" strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span
                  className={cn(
                    "line-clamp-2 w-full font-reading text-[0.75rem] leading-tight",
                    state === "new" ? "text-ink-muted" : "text-ink",
                  )}
                >
                  {idea.title}
                </span>
                <span className="sr-only">
                  {state === "collected"
                    ? " (card collected)"
                    : state === "read"
                      ? " (read, card not yet collected)"
                      : " (not yet read)"}
                  {isNext && ", next to read"}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
