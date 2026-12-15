"use client";
/**
 * A book overview's two ways to jump in, at the top of its cover (Rob,
 * 2026-12-08: "a chapter and key ideas navigator (dropdowns, chapters can
 * borrow the bible navigator) above the fold"). Chapters is the Bible
 * reader's own sheet (ChapterSheet), book switcher and all; Key ideas opens
 * the book's ideas in story order under their parts, the ones read ticked.
 */
import Link from "@/components/myrtle/link";
import { Check, ChevronDown } from "lucide-react";
import { ChapterSheet } from "@/components/bible/chapter-jump";
import {
  JUMP_PILL,
  JUMP_SHEET,
  useEdgeAware,
} from "@/components/myrtle/edge-aware";
import { useProgress } from "@/lib/progress/hooks";
import { cn } from "@/lib/cn";
import { PANEL_FLOATING } from "@/lib/ui";

export type BookJumpPart = {
  title: string;
  ideas: Array<{ id: string; title: string; href: string }>;
};

const SHEET = cn(PANEL_FLOATING, JUMP_SHEET);

export function BookJump({
  book,
  osis,
  name,
  parts,
  className,
  scope = "",
}: {
  book: string;
  osis: string;
  name: string;
  parts: BookJumpPart[];
  className?: string;
  /** Sets its sheets' ids apart where two show on one page (/tfl/design-system's themes). */
  scope?: string;
}) {
  const chaptersId = `book-chapters${scope}`;
  const ideasId = `book-ideas${scope}`;
  const progress = useProgress();
  const read = (id: string) =>
    !!progress?.reads.some((r) => r.book === book && r.idea === id);
  let n = 0;
  useEdgeAware([ideasId]);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <ChapterSheet osis={osis} name={name} id={chaptersId} />
      {parts.length > 0 && (
        <Sheet id={ideasId} label="Key ideas" aria={`Key ideas in ${name}`}>
          <div
            id={ideasId}
            popover="auto"
            className={cn(SHEET, "w-[min(24rem,calc(100vw-2rem))] p-2")}
          >
            {parts.map((part) => (
              <section key={part.title} className="mb-1 last:mb-0">
                {parts.length > 1 && (
                  <h3 className="px-2 pt-2 pb-1 type-ui-heading text-ink">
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
        className={JUMP_PILL}
      >
        {label}
        <ChevronDown aria-hidden className="size-3.5" />
      </button>
      {children}
    </>
  );
}
