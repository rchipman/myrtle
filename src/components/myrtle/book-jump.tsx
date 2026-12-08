"use client";
/**
 * A book overview's two ways to jump in, at the top of its cover (Rob,
 * 2026-12-08: "a chapter and key ideas navigator (dropdowns, chapters can
 * borrow the bible navigator) above the fold"). Chapters opens the Bible
 * reader's chapter squares (ChapterGrid, as in ChapterJump); Key ideas opens
 * the book's ideas in story order under their parts, the ones read ticked.
 */
import Link from "next/link";
import { useRef } from "react";
import { Check, ChevronDown } from "lucide-react";
import { ChapterGrid } from "@/components/bible/chapter-grid";
import { useProgress } from "@/lib/progress/hooks";
import { cn } from "@/lib/cn";

export type BookJumpPart = {
  title: string;
  ideas: Array<{ id: string; title: string; href: string }>;
};

const PILL =
  "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-rule bg-surface-raised/70 px-3 type-ui-label text-ink-muted hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-focus";
const SHEET =
  "m-0 mt-1 max-h-[min(32rem,calc(100dvh-6rem))] overflow-y-auto rounded-lg border border-rule bg-surface-raised p-4 shadow-raised";

export function BookJump({
  book,
  osis,
  name,
  parts,
  className,
}: {
  book: string;
  osis: string;
  name: string;
  parts: BookJumpPart[];
  className?: string;
}) {
  const chapters = useRef<HTMLDivElement>(null);
  const progress = useProgress();
  const read = (id: string) =>
    !!progress?.reads.some((r) => r.book === book && r.idea === id);
  let n = 0;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Sheet id="book-chapters" label="Chapters" aria={`Chapters of ${name}`}>
        <div
          ref={chapters}
          id="book-chapters"
          popover="auto"
          style={place("book-chapters")}
          className={cn(SHEET, "w-[min(22rem,calc(100vw-2rem))]")}
        >
          <p className="mb-3 type-headline-s text-ink">{name}</p>
          <ChapterGrid
            osis={osis}
            summary
            onPick={() => chapters.current?.hidePopover()}
          />
        </div>
      </Sheet>
      {parts.length > 0 && (
        <Sheet id="book-ideas" label="Key ideas" aria={`Key ideas in ${name}`}>
          <div
            id="book-ideas"
            popover="auto"
            style={place("book-ideas")}
            className={cn(SHEET, "w-[min(24rem,calc(100vw-2rem))] p-2")}
          >
            {parts.map((part) => (
              <section key={part.title} className="mb-1 last:mb-0">
                {parts.length > 1 && (
                  <h3 className="px-2 pt-2 pb-1 type-ui-caption tracking-[0.12em] text-ink-muted uppercase">
                    {part.title}
                  </h3>
                )}
                <ol>
                  {part.ideas.map((idea) => {
                    const done = read(idea.id);
                    n++;
                    return (
                      <li key={idea.id}>
                        <Link
                          href={idea.href}
                          className="flex items-baseline gap-2.5 rounded-md px-2 py-1.5 font-ui text-sm text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
                        >
                          <span className="w-5 shrink-0 text-right text-ink-muted tabular-nums">
                            {n}
                          </span>
                          <span className="flex-1">{idea.title}</span>
                          {done && (
                            <Check
                              aria-label="Read"
                              className="size-3.5 shrink-0 self-center text-ink-muted"
                              strokeWidth={3}
                            />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}

const place = (id: string) =>
  ({
    positionAnchor: `--${id}`,
    inset: "auto",
    top: "anchor(bottom)",
    left: "anchor(left)",
    // near the right edge of a phone, line up on the pill's right instead
    positionTryFallbacks: "flip-inline",
  }) as React.CSSProperties;

function Sheet({
  id,
  label,
  aria,
  children,
}: {
  id: string;
  label: string;
  aria: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={aria}
        style={{ anchorName: `--${id}` } as React.CSSProperties}
        className={PILL}
      >
        {label}
        <ChevronDown aria-hidden className="size-3.5" />
      </button>
      {children}
    </>
  );
}
