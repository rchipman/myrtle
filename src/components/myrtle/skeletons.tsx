"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { PANEL_RAISED } from "@/lib/ui";
import {
  SkBlock,
  SkCard,
  SkChoices,
  SkCircle,
  SkHeading,
  Skeleton,
  SkLine,
  SkParagraph,
  SkPill,
  SkRow,
  SkVerses,
} from "./skeleton";

/**
 * One skeleton per page type (docs/plans/loading-skeletons.md), built from the
 * atoms in skeleton.tsx. Each fills its container; the page gives the width.
 */

/** An article with a hero: book, idea, era, deep dive, glossary entry. */
export function ArticleSkeleton({ label }: { label?: string }) {
  return (
    <Skeleton label={label}>
      <SkBlock aspect="21/9" className="rounded-2xl" />
      <SkHeading className="mt-6" w="2/3" />
      <SkParagraph lines={2} size="body" className="mt-3 max-w-prose" />
      <div className="mt-8 max-w-prose space-y-5">
        <SkParagraph lines={4} size="body" />
        <SkParagraph lines={3} size="body" />
      </div>
    </Skeleton>
  );
}

/** An index of cards (grid) or rows (list). */
export function IndexSkeleton({
  label,
  variant = "grid",
  count = 6,
}: {
  label?: string;
  variant?: "grid" | "list";
  count?: number;
}) {
  return (
    <Skeleton label={label}>
      <SkHeading w="1/3" />
      <div className="mt-4 flex gap-2">
        <SkPill size="sm" w="w-16" />
        <SkPill size="sm" w="w-20" />
        <SkPill size="sm" w="w-14" />
      </div>
      {variant === "grid" ? (
        <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3">
          {Array.from({ length: count }, (_, i) => (
            <SkCard key={i} />
          ))}
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {Array.from({ length: count }, (_, i) => (
            <SkRow key={i} />
          ))}
        </div>
      )}
    </Skeleton>
  );
}

/** A Bible chapter: its heading, then verses. */
export function ChapterSkeleton({
  label,
  title,
}: {
  label?: string;
  /** The real heading, when the page knows it. */
  title?: string;
}) {
  return (
    <Skeleton label={label}>
      {title ? (
        <h1 className="type-headline-l">{title}</h1>
      ) : (
        <SkHeading kicker={false} w="1/3" />
      )}
      <SkVerses verses={6} className="mt-6 max-w-prose" />
    </Skeleton>
  );
}

/** One card at a time: book test, path test, review, path session. */
export function FlowSkeleton({ label }: { label?: string }) {
  return (
    <Skeleton label={label} className="mx-auto max-w-xl">
      <div className="flex items-center justify-between">
        <SkLine size="caption" w="1/4" className="w-24" />
        <SkCircle size={32} />
      </div>
      <SkBlock className="mt-3 h-1.5 rounded-full" />
      <SkHeading size="heading" w="3/4" className="mt-8" />
      <SkChoices className="mt-6" />
      <div className="mt-6 flex justify-end">
        <SkPill w="w-32" />
      </div>
    </Skeleton>
  );
}

/** A map: the chart, with a bar of filters over it. */
export function MapSkeleton({
  label,
  aspect = "4/3",
  className,
}: {
  label?: string;
  aspect?: string;
  className?: string;
}) {
  return (
    <Skeleton label={label} className={className}>
      <div className="mb-3 flex gap-2">
        <SkPill size="sm" w="w-20" />
        <SkPill size="sm" w="w-24" />
        <SkPill size="sm" w="w-16" />
      </div>
      <SkBlock aspect={aspect} className="rounded-2xl" />
    </Skeleton>
  );
}

/** A journey tab body. The levels header above it is drawn for real. */
export function JourneySkeleton({
  label,
  variant = "road",
}: {
  label?: string;
  variant?: "road" | "shelf" | "deck" | "marks" | "list";
}) {
  return (
    <Skeleton label={label}>
      <SkHeading size="heading" w="1/3" />
      {variant === "road" && (
        <div className="mt-6 space-y-6">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-4">
              <SkCircle size={56} />
              <div className="flex-1">
                <SkLine size="heading" w="1/2" />
                <SkLine size="caption" w="3/4" />
              </div>
            </div>
          ))}
        </div>
      )}
      {variant === "shelf" && (
        <div className="mt-6 flex h-56 items-end gap-1.5">
          {[88, 72, 96, 80, 64, 92, 76, 84, 70, 90].map((h, i) => (
            <div key={i} className="w-7" style={{ height: `${h}%` }}>
              <SkBlock className="h-full rounded-sm" />
            </div>
          ))}
        </div>
      )}
      {variant === "deck" && (
        <div className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <SkBlock key={i} aspect="5/7" />
          ))}
        </div>
      )}
      {variant === "marks" && (
        <div className="mt-6 grid grid-cols-4 gap-4 sm:grid-cols-6">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <SkCircle size={56} />
              <SkLine size="caption" w="3/4" />
            </div>
          ))}
        </div>
      )}
      {variant === "list" && (
        <div className="mt-6 space-y-4">
          {Array.from({ length: 5 }, (_, i) => (
            <SkRow key={i} />
          ))}
        </div>
      )}
    </Skeleton>
  );
}

/**
 * FocusCard's frame (focus-card.tsx), loading: the same card at the same
 * size, its top bar (leave, crumb, passport, the journey badge) and segmented
 * progress, the body, and the foot bar. A page in it brings its own body,
 * aside and foot.
 */
function FocusFrameSkeleton({
  label,
  aside,
  foot,
  children,
}: {
  label: string;
  aside?: ReactNode;
  foot: ReactNode;
  children: ReactNode;
}) {
  return (
    <Skeleton
      label={label}
      className="-mx-6 flex min-h-dvh flex-col md:mx-0 md:items-center md:justify-center md:py-6"
    >
      <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-page md:h-[min(88dvh,50rem)] md:max-w-[54rem] md:rounded-xl md:border md:border-rule md:bg-surface-raised md:shadow-raised">
        <div className="shrink-0 px-4 pt-2 pb-2">
          <div className="flex h-11 items-center gap-2">
            <div className="-ml-2 grid size-11 shrink-0 place-items-center">
              <SkCircle size={20} />
            </div>
            <SkLine size="caption" w="1/3" className="min-w-0 flex-1" />
            <SkBlock className="h-8 w-6 shrink-0 rounded-sm" />
            <SkCircle size={44} className="sm:hidden" />
            <SkPill w="w-34" className="max-sm:hidden" />
          </div>
          <div className="flex h-6 items-center gap-1">
            {Array.from({ length: 12 }, (_, i) => (
              <SkBlock
                key={i}
                className={cn("h-1 flex-1 rounded-full", i === 0 && "grow-2")}
              />
            ))}
          </div>
        </div>
        <div className="flex min-h-0 flex-1">
          {aside}
          <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
            {children}
          </div>
        </div>
        <div className="flex h-17 shrink-0 items-center gap-2 border-t border-rule px-4 py-3">
          {foot}
        </div>
      </div>
    </Skeleton>
  );
}

/**
 * A Path stop (/path/<stop>), as it opens on its first step: the parts list
 * beside it on a wide screen, the place's picture across the top, its title
 * centred and the text under it; Play in the foot bar between the step's
 * line and Continue.
 */
export function StopSkeleton({ label = "the stop" }: { label?: string }) {
  return (
    <FocusFrameSkeleton
      label={label}
      aside={
        <div className="hidden w-64 shrink-0 space-y-5 border-r border-rule px-5 py-4 md:block">
          <SkLine size="kicker" w="2/3" />
          {[3, 2, 4].map((rows, i) => (
            <div key={i} className="space-y-2">
              <SkLine w="1/2" />
              {Array.from({ length: rows }, (_, j) => (
                <div key={j} className="flex items-center gap-2 pl-2">
                  <SkCircle size={10} />
                  <SkLine size="caption" w="2/3" className="flex-1" />
                </div>
              ))}
            </div>
          ))}
        </div>
      }
      foot={
        <>
          <SkLine size="caption" w="1/4" className="min-w-0 flex-1" />
          <SkCircle size={40} />
          <SkCircle size={24} />
          <div className="flex flex-1 justify-end">
            <SkCircle size={44} className="sm:hidden" />
            <SkPill w="w-44" className="max-sm:hidden" />
          </div>
        </>
      }
    >
      <SkBlock className="aspect-[5/2] rounded-none md:aspect-[12/5]" />
      <div className="mx-auto max-w-(--read-measure) px-5 md:px-8">
        <SkLine size="title" w="1/2" className="mt-5 justify-center" />
        <SkParagraph lines={5} size="body" className="mt-4" />
        <div className="mt-6 border-t border-rule pt-5">
          <SkLine size="kicker" w="1/3" />
          <SkParagraph lines={4} size="body" className="mt-2" />
        </div>
      </div>
    </FocusFrameSkeleton>
  );
}

/**
 * A key idea's opening (/read/<book>/open/<idea>): its kicker, title and
 * line centred over the picture and its credit, Start reading in the foot
 * bar.
 */
export function IdeaSkeleton({ label = "the idea" }: { label?: string }) {
  return (
    <FocusFrameSkeleton
      label={label}
      foot={
        <div className="flex flex-1 justify-end">
          <SkPill w="w-40" />
        </div>
      }
    >
      <div className="mx-auto flex max-w-[39rem] flex-col items-center px-5 pt-8 text-center md:pt-10">
        <SkLine size="kicker" w="1/3" className="w-full justify-center" />
        <div className="mt-2 w-full">
          <SkLine size="title" w="full" className="w-full justify-center" />
          <SkLine
            size="title"
            w="2/3"
            className="w-full justify-center md:hidden"
          />
        </div>
        <SkLine size="caption" w="2/3" className="mt-3 w-full justify-center" />
        <SkBlock aspect="3/2" className="mt-6" />
        <SkLine size="caption" w="3/4" className="mt-2 w-full justify-center" />
      </div>
    </FocusFrameSkeleton>
  );
}

/**
 * The Path board (/path): its bar, the rewards line, the chart with the open
 * stop's large medallion and card among the smaller ones, then the stop
 * numbers and Walk the path.
 */
export function BoardSkeleton({ label = "the path" }: { label?: string }) {
  const stops: Array<[left: string, top: string, size: number]> = [
    ["18%", "34%", 64],
    ["38%", "14%", 64],
    ["58%", "8%", 64],
    ["68%", "30%", 52],
    ["28%", "58%", 64],
    ["70%", "56%", 52],
  ];
  return (
    <Skeleton label={label} className="-mx-6 flex h-dvh flex-col md:-mx-12">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-rule px-4 md:px-20">
        <SkCircle size={20} />
        <SkLine w="1/3" className="min-w-0 flex-1" />
        <SkBlock className="h-8 w-6 shrink-0 rounded-sm" />
        <SkCircle size={44} className="sm:hidden" />
        <SkPill w="w-34" className="max-sm:hidden" />
      </div>
      <div className="flex h-8 shrink-0 items-center justify-center">
        <SkLine size="caption" w="1/3" className="w-full justify-center" />
      </div>
      <div className="relative min-h-0 flex-1">
        <SkBlock className="absolute inset-0 rounded-none opacity-60" />
        {/* the board's other stops, around the open one */}
        {stops.map(([left, top, size], i) => (
          <div key={i} className="absolute" style={{ left, top }}>
            <SkCircle size={size} />
          </div>
        ))}
        <div className="absolute inset-x-0 top-[22%] flex justify-center md:top-[26%]">
          <SkCircle size={200} className="max-md:hidden" />
          <SkCircle size={128} className="md:hidden" />
        </div>
        <div
          className={cn(
            PANEL_RAISED,
            "absolute inset-x-6 top-[62%] mx-auto max-w-sm p-5",
          )}
        >
          <SkLine size="kicker" w="1/2" className="w-full justify-center" />
          <SkLine size="title" w="2/3" className="w-full justify-center" />
          <div className="mt-3 flex items-center gap-3 border-t border-rule pt-3">
            <SkCircle size={48} />
            <div className="flex-1">
              <SkLine w="1/2" />
              <SkLine size="caption" w="3/4" />
            </div>
            <SkCircle size={40} />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-center gap-4 px-4 py-4">
        <div className="flex w-full max-w-3xl items-center justify-between">
          <SkCircle size={40} />
          <div className="flex gap-2">
            {Array.from({ length: 5 }, (_, i) => (
              <SkCircle key={i} size={32} />
            ))}
          </div>
          <SkCircle size={40} />
        </div>
        <SkPill w="w-50" className="h-14" />
      </div>
    </Skeleton>
  );
}

/** Home: insurance only, since the hero is static. */
export function HomeSkeleton({ className }: { className?: string }) {
  return (
    <Skeleton className={cn(className)}>
      <SkBlock aspect="16/9" className="rounded-none" />
      <div className="mx-auto mt-8 max-w-3xl">
        <SkHeading w="2/3" />
        <SkParagraph lines={2} className="mt-3" />
      </div>
    </Skeleton>
  );
}
