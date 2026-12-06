"use client";
/**
 * A row of the trophy shelf: one kind of award (or one section of the
 * Bible's bookmarks) that scrolls sideways, with its name and tally above it
 * and arrows to page through on wider screens. On touch it is a plain swipe.
 */
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Carousel({
  label,
  tally,
  children,
  className,
}: {
  label: string;
  /** "2 of 5 earned" */
  tally?: string;
  /** The row's items: each an <li>, given a fixed width by the caller. */
  children: ReactNode;
  className?: string;
}) {
  const row = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const update = () =>
      setEdges({
        start: el.scrollLeft <= 4,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
      });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const page = (dir: 1 | -1) =>
    row.current?.scrollBy({
      left: dir * row.current.clientWidth * 0.85,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });

  return (
    <div role="group" aria-label={label} className={className}>
      <div className="flex items-center justify-between gap-4">
        <h3 className="flex items-baseline gap-3 font-ui">
          <span className="text-sm font-semibold">{label}</span>
          {tally && (
            <span className="text-xs text-ink-muted tabular-nums">{tally}</span>
          )}
        </h3>
        {!(edges.start && edges.end) && (
          <div className="hidden gap-2 sm:flex">
            <button
              type="button"
              onClick={() => page(-1)}
              disabled={edges.start}
              className="shelf-arrow size-9! disabled:opacity-40 disabled:shadow-none"
            >
              <ChevronLeft aria-hidden className="size-4" />
              <span className="sr-only">Earlier in {label}</span>
            </button>
            <button
              type="button"
              onClick={() => page(1)}
              disabled={edges.end}
              className="shelf-arrow size-9! disabled:opacity-40 disabled:shadow-none"
            >
              <ChevronRight aria-hidden className="size-4" />
              <span className="sr-only">Later in {label}</span>
            </button>
          </div>
        )}
      </div>
      <ul
        ref={row}
        className={cn(
          "-mx-6 mt-3 flex [scrollbar-color:var(--rule-strong)_transparent] [scrollbar-width:thin] snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pt-1 pb-4",
          "sm:mx-0 sm:scroll-px-0 sm:px-0",
        )}
      >
        {children}
      </ul>
    </div>
  );
}

/** A carousel item's width: most of a phone's width, a fixed card beyond. */
export const SLIDE = "w-[82vw] max-w-80 shrink-0 snap-start sm:w-80";
