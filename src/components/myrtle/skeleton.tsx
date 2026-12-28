"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Loading skeletons (docs/plans/loading-skeletons.md). Quiet blocks in the
 * shape of what is coming, so nothing jumps when it lands. One recipe: ink at
 * 5% (10% on the ink theme), a slow breathing pulse that stops under reduced
 * motion.
 */
export const SK =
  "bg-ink/[0.06] ink:bg-ink/10 animate-[sk-breathe_1.6s_ease-in-out_infinite] motion-reduce:animate-none";

const WIDTH = {
  full: "w-full",
  "3/4": "w-3/4",
  "2/3": "w-2/3",
  "1/2": "w-1/2",
  "1/3": "w-1/3",
  "1/4": "w-1/4",
} as const;
type Width = keyof typeof WIDTH;

/** Each size takes the line-height of the type it stands for. */
const LINE = {
  caption: "type-ui-caption",
  ui: "type-ui-body",
  body: "type-body-reading",
  heading: "type-headline-s",
  title: "type-headline-l",
  kicker: "type-kicker",
} as const;

/* ---------- atoms ---------- */

/** One line of text, as tall as its line-height. */
export function SkLine({
  w = "full",
  size = "ui",
  className,
}: {
  w?: Width;
  size?: keyof typeof LINE;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn("flex h-[1lh] items-center", LINE[size], className)}
    >
      <div className={cn(SK, "h-[0.62em] rounded-sm", WIDTH[w])} />
    </div>
  );
}

/** A picture, scene, card face or map. Give an aspect or a height class. */
export function SkBlock({
  aspect,
  className,
}: {
  /** CSS aspect-ratio, "16/9", "3/4". */
  aspect?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(SK, "w-full rounded-xl", className)}
      style={aspect ? { aspectRatio: aspect } : undefined}
    />
  );
}

/**
 * A picture still loading in a frame that already has its shape. Put it right
 * before the picture, inside the positioned frame: the picture paints over it,
 * and globals.css ("Loading pictures") takes it away once the picture has
 * loaded or failed.
 */
export function SkPicture() {
  return (
    <span
      aria-hidden
      data-sk-picture=""
      className={cn(SK, "absolute inset-0")}
    />
  );
}

/** A medallion, seal, stamp or avatar. */
export function SkCircle({
  size = 48,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(SK, "shrink-0 rounded-full", className)}
      style={{ width: size, height: size }}
    />
  );
}

/** A button or chip, as tall as Button's sizes. */
export function SkPill({
  size = "md",
  w = "w-28",
  className,
}: {
  size?: "sm" | "md";
  /** A width class. */
  w?: string;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        SK,
        "rounded-pill",
        size === "sm" ? "h-8" : "h-11",
        w,
        className,
      )}
    />
  );
}

/**
 * The wrapper every skeleton sits in. It holds its space from the first frame
 * but stays invisible for 150ms, so a fast load never flashes. Screen readers
 * hear the label ("Loading your journey…") once.
 */
export function Skeleton({
  label,
  className,
  children,
}: {
  /** What is loading, after the word: "your journey". */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn("animate-[sk-in_0s_150ms_forwards] opacity-0", className)}
    >
      <span className="sr-only">
        {label ? `Loading ${label}…` : "Loading…"}
      </span>
      {children}
    </div>
  );
}

/**
 * Whether the real content may replace its skeleton. A load under 150ms shows
 * no skeleton at all; once one has shown, it stays at least 300ms.
 */
export function useSkeletonDone(ready: boolean): boolean {
  const start = useRef(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!start.current) start.current = performance.now();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const elapsed = performance.now() - (start.current || performance.now());
    const wait = elapsed < 150 ? 0 : Math.max(0, 450 - elapsed);
    const t = setTimeout(() => setDone(true), wait);
    return () => clearTimeout(t);
  }, [ready]);
  return ready && done;
}

/* ---------- molecules ---------- */

/** A kicker line over a headline. */
export function SkHeading({
  size = "title",
  w = "1/2",
  kicker = true,
  className,
}: {
  size?: "heading" | "title";
  w?: Width;
  kicker?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      {kicker && <SkLine size="kicker" w="1/4" />}
      <SkLine size={size} w={w} />
    </div>
  );
}

/** A paragraph: n lines, the last one short. */
export function SkParagraph({
  lines = 3,
  size = "ui",
  className,
}: {
  lines?: number;
  size?: "ui" | "body" | "caption";
  className?: string;
}) {
  return (
    <div className={className}>
      {Array.from({ length: lines }, (_, i) => (
        <SkLine key={i} size={size} w={i === lines - 1 ? "2/3" : "full"} />
      ))}
    </div>
  );
}

/** A card: picture, then a title and a line (book, path, deep dive). */
export function SkCard({
  aspect = "4/3",
  className,
}: {
  aspect?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <SkBlock aspect={aspect} />
      <SkLine size="heading" w="2/3" />
      <SkLine size="caption" w="1/2" />
    </div>
  );
}

/** A row: medallion plus two lines (glossary, people, marks, sources). */
export function SkRow({
  circle = 44,
  className,
}: {
  circle?: number;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <SkCircle size={circle} />
      <div className="min-w-0 flex-1">
        <SkLine w="1/2" />
        <SkLine size="caption" w="3/4" />
      </div>
    </div>
  );
}

/** Verses: a small number then reading-size lines. */
export function SkVerses({
  verses = 4,
  className,
}: {
  verses?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      {Array.from({ length: verses }, (_, i) => (
        <div key={i} className="flex gap-2">
          <SkLine size="caption" className="w-4 shrink-0" />
          <div className="flex-1">
            <SkLine size="body" />
            <SkLine size="body" w={i % 2 ? "1/2" : "3/4"} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Answer rows of a quiz or test. */
export function SkChoices({
  n = 4,
  className,
}: {
  n?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} aria-hidden className={cn(SK, "h-12 rounded-lg")} />
      ))}
    </div>
  );
}
