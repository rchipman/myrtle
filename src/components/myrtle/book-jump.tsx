"use client";
/**
 * A book overview's two ways to jump in, at the top of its cover (Rob,
 * 2026-12-08: "a chapter and key ideas navigator (dropdowns, chapters can
 * borrow the bible navigator) above the fold"). Chapters opens the Bible
 * reader's chapter squares (ChapterGrid, as in ChapterJump); Key ideas opens
 * the book's ideas in story order under their parts, the ones read ticked.
 */
import Link from "@/components/myrtle/link";
import { useEffect, useRef } from "react";
import { Check, ChevronDown } from "lucide-react";
import { ChapterGrid } from "@/components/bible/chapter-grid";
import { useProgress } from "@/lib/progress/hooks";
import { cn } from "@/lib/cn";
import { PANEL_FLOATING } from "@/lib/ui";

export type BookJumpPart = {
  title: string;
  ideas: Array<{ id: string; title: string; href: string }>;
};

const PILL =
  "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-rule bg-surface-raised/70 px-3 type-ui-label text-ink-muted hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-focus";
const SHEET = cn(
  PANEL_FLOATING,
  "fixed inset-auto m-0 max-h-[min(32rem,calc(100dvh-6rem))] overflow-y-auto p-4",
);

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
  const chapters = useRef<HTMLDivElement>(null);
  const progress = useProgress();
  const read = (id: string) =>
    !!progress?.reads.some((r) => r.book === book && r.idea === id);
  let n = 0;
  useEdgeAware([chaptersId, ideasId]);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Sheet id={chaptersId} label="Chapters" aria={`Chapters of ${name}`}>
        <div
          ref={chapters}
          id={chaptersId}
          popover="auto"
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

/**
 * Sets a sheet under its pill, kept inside the screen: slid left when it
 * would run off the right edge, opened upward when there is no room below
 * (Rob, 2026-12-10: "edge aware"). Done here, not with CSS anchors, which
 * older iPhones lack and which could only flip a sheet to one side of a
 * pill in the middle of a phone's row.
 */
function useEdgeAware(ids: string[]) {
  const key = ids.join(" ");
  useEffect(() => {
    const undo = key.split(" ").map((id) => {
      const pop = document.getElementById(id);
      const btn = document.querySelector<HTMLElement>(
        `[popovertarget="${id}"]`,
      );
      if (!pop || !btn) return () => {};
      const fit = () => {
        const b = btn.getBoundingClientRect();
        const M = 8;
        pop.style.maxHeight = "";
        const w = pop.offsetWidth;
        const h = pop.offsetHeight;
        const below = innerHeight - b.bottom - 4 - M;
        const above = b.top - 4 - M;
        const down = h <= below || below >= above;
        pop.style.left = `${Math.max(M, Math.min(b.left, innerWidth - w - M))}px`;
        pop.style.maxHeight = `${Math.min(h, down ? below : above)}px`;
        pop.style.top = down
          ? `${b.bottom + 4}px`
          : `${b.top - 4 - Math.min(h, above)}px`;
      };
      const onToggle = (e: Event) => {
        const open = (e as ToggleEvent).newState === "open";
        if (open) fit();
        const act = open ? addEventListener : removeEventListener;
        act("resize", fit);
        act("scroll", fit, true);
      };
      pop.addEventListener("toggle", onToggle);
      return () => {
        pop.removeEventListener("toggle", onToggle);
        removeEventListener("resize", fit);
        removeEventListener("scroll", fit, true);
      };
    });
    return () => undo.forEach((f) => f());
  }, [key]);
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
        className={PILL}
      >
        {label}
        <ChevronDown aria-hidden className="size-3.5" />
      </button>
      {children}
    </>
  );
}
