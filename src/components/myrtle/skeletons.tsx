"use client";

import { cn } from "@/lib/cn";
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
