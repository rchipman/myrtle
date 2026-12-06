"use client";
/**
 * The Atlas's timeline: the eras of the grand story in order, as a row of
 * stops along a line. Choosing one keeps that part of the story's places
 * bright and fades the rest; "All" shows everything. Eras with no places in
 * the books so far stay on the line, muted, so the whole story is in view.
 * It is a radio group: the arrow keys move between the eras that have places.
 * Ordered by the story, not by year: early dates are disputed.
 */
import { useEffect, useRef } from "react";
import { ERAS, type EraId } from "@/lib/story";
import { cn } from "@/lib/cn";

type Stop = { id: EraId | null; label: string; count: number };

export function AtlasTimeline({
  counts,
  era,
  onEra,
  className,
}: {
  /** Places on the map in each era. */
  counts: Map<EraId, number>;
  era: EraId | null;
  onEra: (era: EraId | null) => void;
  className?: string;
}) {
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const stops: Stop[] = [
    { id: null, label: "All", count: total },
    ...ERAS.map((e) => ({
      id: e.id,
      label: e.label,
      count: counts.get(e.id) ?? 0,
    })),
  ];
  const live = stops.filter((s) => s.count > 0);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const strip = useRef<HTMLDivElement>(null);

  // Where the row scrolls (phones), keep the chosen era in view.
  useEffect(() => {
    const box = strip.current;
    const b = refs.current.get(era ?? "all");
    if (!box || !b || box.scrollWidth <= box.clientWidth) return;
    // the stop's <li> is positioned within the row's <ol>
    const at = (b.parentElement as HTMLElement).offsetLeft;
    const left = at - (box.clientWidth - b.offsetWidth) / 2;
    box.scrollTo({
      left,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [era]);

  const move = (by: number) => {
    const at = live.findIndex((s) => s.id === era);
    const next = live[(at + by + live.length) % live.length];
    onEra(next.id);
    refs.current.get(next.id ?? "all")?.focus();
  };

  return (
    <div
      ref={strip}
      role="radiogroup"
      aria-label="Part of the story"
      onKeyDown={(e) => {
        const by =
          e.key === "ArrowRight" || e.key === "ArrowDown"
            ? 1
            : e.key === "ArrowLeft" || e.key === "ArrowUp"
              ? -1
              : 0;
        if (!by) return;
        e.preventDefault();
        move(by);
      }}
      className={cn(
        "atlas-timeline overflow-x-auto rounded-lg border border-rule bg-surface-raised/95 shadow-raised backdrop-blur-sm",
        className,
      )}
    >
      <ol className="relative flex min-w-max items-start px-2 pt-2.5 pb-1.5">
        {/* the line the stops sit on, from the first dot to the last */}
        <span
          aria-hidden
          className="absolute top-[1.0625rem] right-8 left-8 h-px bg-rule-strong"
        />
        {stops.map((s) => {
          const on = s.id === era;
          const empty = s.count === 0;
          return (
            <li key={s.id ?? "all"} className="relative">
              <button
                ref={(b) => {
                  if (b) refs.current.set(s.id ?? "all", b);
                }}
                type="button"
                role="radio"
                aria-checked={on}
                aria-disabled={empty || undefined}
                tabIndex={on ? 0 : -1}
                onClick={() => !empty && onEra(s.id)}
                title={
                  empty
                    ? "No places from the books so far"
                    : `${s.count} ${s.count === 1 ? "place" : "places"}`
                }
                className={cn(
                  "group flex w-[5.25rem] flex-col items-center gap-1 rounded-sm px-1 pb-0.5 focus-visible:outline-2 focus-visible:outline-focus",
                  empty ? "cursor-default" : "cursor-pointer",
                  s.id === null && "w-14",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "block rounded-full border-2 transition-[width,height]",
                    on
                      ? "size-3.5 border-ink bg-ink"
                      : empty
                        ? "mt-0.5 size-2.5 border-rule-strong bg-surface-raised"
                        : "size-3.5 border-ink bg-surface-raised group-hover:bg-surface-sunken",
                  )}
                />
                <span
                  className={cn(
                    "text-center font-ui text-[0.6875rem] leading-tight text-balance",
                    on
                      ? "font-semibold text-ink"
                      : empty
                        ? "text-ink-muted/70"
                        : "text-ink group-hover:underline",
                  )}
                >
                  {s.label}
                </span>
                <span className="sr-only">
                  {empty
                    ? ", no places yet"
                    : `, ${s.count} ${s.count === 1 ? "place" : "places"}`}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
