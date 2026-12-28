"use client";

import { Fragment, type CSSProperties, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Library,
  ListOrdered,
  PanelLeftClose,
  X,
} from "lucide-react";
import Link from "@/components/myrtle/link";
import { FocusBar } from "@/components/shell/focus-bar";
import { PAPER } from "@/components/passport/ink";
import { FocusJourneyBadge } from "@/components/shell/journey-badge";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { cn } from "@/lib/cn";
import { KICKER } from "@/lib/ui";
import { cancelPending } from "./nav-skeleton";
import {
  SK,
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

/* ---------- full-screen pages: the frame drawn for real (mock B) ---------- */

/** The one darker shape on a waiting page: where its main button lands. */
const SK_GO = cn(SK, "bg-ink/[0.15] ink:bg-ink/20");

/** A fixed-width line of text waiting, as tall as its line-height. */
function SkSpan({
  w,
  size = "caption",
  className,
}: {
  /** A width class. */
  w: string;
  size?: "caption" | "ui" | "body" | "kicker" | "title" | "lead";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-[1lh] shrink items-center",
        {
          caption: "type-ui-caption",
          ui: "type-ui-body",
          body: "type-body-reading",
          kicker: "type-kicker",
          title: "type-headline-l",
          lead: "type-lead",
        }[size],
        className,
      )}
    >
      <span className={cn(SK, "block h-[0.62em] max-w-full rounded-sm", w)} />
    </span>
  );
}

/** A painted scene waiting: faint hills that fade into the page, as
 * Myrtle's sketches do, so the picture seems to be painted in. */
function SkScene({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 600 320"
      preserveAspectRatio="none"
      fill="currentColor"
      className={cn(
        "block w-full text-ink mask-[linear-gradient(to_bottom,transparent_8%,black_45%,black_72%,transparent)]",
        className,
      )}
    >
      <path
        opacity=".05"
        d="M0 96C50 62 110 118 180 130S260 122 300 124 400 134 460 112 550 60 600 92V320H0Z"
      />
      <path
        opacity=".07"
        d="M0 176C90 142 170 168 250 180S350 184 400 172 520 148 600 166V320H0Z"
      />
      <path
        opacity=".08"
        d="M0 226C80 204 180 214 266 258L250 320H0ZM600 220C520 200 420 218 344 256L362 320H600Z"
      />
    </svg>
  );
}

/** The little passport or deck beside the journey badge, waiting. */
function SkCover() {
  return (
    <span aria-hidden className="grid size-11 shrink-0 place-items-center">
      <span className={cn(SK_GO, "h-8 w-5.5 rounded-sm")} />
    </span>
  );
}

/** The segmented bar's empty track, as FocusCard draws it before it fills:
 * one segment per step, split into a bar per slide where a step has
 * several, the first a little thicker (the one being read); a diamond ends
 * each step with questions. */
function SkSegments({
  steps,
  shortFrom,
}: {
  /** Each step's slides, and whether it ends in a diamond. */
  steps: Array<[slides: number, mark?: boolean]>;
  shortFrom?: number;
}) {
  return steps.map(([slides, mark], i) => (
    <span
      key={i}
      className={cn(
        "relative block flex-1",
        shortFrom !== undefined && i >= shortFrom && "md:max-w-10",
      )}
      style={slides > 1 ? { flexGrow: slides } : undefined}
    >
      <span className="flex gap-0.5">
        {Array.from({ length: slides }, (_, j) => (
          <span
            key={j}
            className={cn(
              "block flex-1 rounded-full",
              i === 0 ? "h-1.5 bg-rule-strong" : "h-1 bg-rule",
            )}
          />
        ))}
      </span>
      {mark && (
        <span className="absolute top-1/2 right-0 size-2 -translate-y-1/2 rotate-45 border-[1.5px] border-rule-strong bg-surface-raised" />
      )}
    </span>
  ));
}

/** A Path stop's steps as nearly every stop has them (18 slides): where we
 * are, a reading of six slides and its check, another and its check, then
 * where it happened, the idea's card and reflect. The route alone can't say
 * a stop's own count (the page reads it from its decks), and every Whole
 * Story stop measured has this shape or one slide off it. */
const STOP_STEPS: Array<[number, boolean?]> = [
  [1],
  [6],
  [1, true],
  [6],
  [1, true],
  [1],
  [1],
  [1],
];

/** The parts list as a stop opens it: where we are (one line, its one
 * part, the one being read), a reading (two lines, four parts), its check
 * (one line, one part), the next reading; the widths of each line. */
const STOP_PARTS: Array<[string[], string[]]> = [
  [["w-21"], ["w-24"]],
  [
    ["w-48", "w-28"],
    ["w-24", "w-20", "w-24", "w-18"],
  ],
  [["w-14"], ["w-19"]],
  [
    ["w-48", "w-12"],
    ["w-24", "w-23", "w-21", "w-24"],
  ],
];

/**
 * FocusCard's frame (focus-card.tsx), drawn for real while its page loads:
 * the same card at the same size, the way out, the caption, the journey
 * badge and the bar's empty track; only what the page brings waits.
 */
function FocusFrameSkeleton({
  label,
  leave,
  caption,
  status,
  bar,
  aside,
  foot,
  children,
}: {
  label: string;
  leave: { href: string; label: string };
  caption: ReactNode;
  /** Before the cover: the page's own count or tools, waiting. */
  status?: ReactNode;
  bar: ReactNode;
  aside?: ReactNode;
  foot: ReactNode;
  children: ReactNode;
}) {
  return (
    <Skeleton
      label={label}
      className="-mx-6 flex min-h-dvh flex-col md:mx-0 md:items-center md:justify-center md:py-6"
    >
      {/* focus-card and focus-card-head, as FocusCard draws them, so a
          child marked data-bleed (a Path stop's sketch) floats the controls
          over it in the tone the loaded page has (globals.css, Bleeding
          lead) */}
      <div className="focus-card relative flex h-dvh w-full flex-col overflow-hidden bg-page md:h-[min(88dvh,50rem)] md:max-w-[54rem] md:rounded-xl md:border md:border-rule md:bg-surface-raised md:shadow-raised">
        <div className="focus-card-head relative z-10 shrink-0 px-4 pt-2 pb-2">
          <div className="flex items-center gap-2">
            <Link
              href={leave.href}
              aria-label={leave.label}
              // turning back to the page still on screen ends the wait there;
              // onNavigate, not onClick: a link opened in a new tab leaves this
              // tab's wait running (Codex, abb70928)
              onNavigate={cancelPending}
              className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <X aria-hidden className="size-5" />
            </Link>
            <div className="flex min-w-0 flex-1 items-center gap-1.5 type-ui-caption text-ink-muted">
              {caption}
            </div>
            {status}
            <SkCover />
            <FocusJourneyBadge />
          </div>
          <div aria-hidden className="flex h-6 items-center gap-1">
            {bar}
          </div>
        </div>
        <div className="flex min-h-0 flex-1">
          {aside}
          <div className="min-h-0 min-w-0 flex-1 overflow-hidden [container:idea-card/size]">
            {children}
          </div>
        </div>
        <div className="relative flex h-[4.3rem] shrink-0 items-center gap-2 border-t border-rule px-4">
          {foot}
        </div>
      </div>
    </Skeleton>
  );
}

/**
 * A Path stop (/path/<stop>), as it opens on its first slide: the parts
 * list beside it on a wide screen, the scene painted faint across the top,
 * the title centred, the opening words around the big first letter, and the
 * foot bar with Play in the middle and Continue at the end.
 */
export function StopSkeleton({
  label = "the step",
  from,
}: {
  label?: string;
  /** The page being left: the way out turns back to it, as a stop's own
   * board isn't known until it loads (any path's stop is /path/<stop>). */
  from?: string;
}) {
  return (
    <FocusFrameSkeleton
      label={label}
      leave={{
        href: from ?? "/path",
        label: from ? "Turn back" : "Leave this step: back to the Path",
      }}
      caption={
        <>
          <SkSpan w="w-24" className="max-sm:hidden" />
          <ChevronRight aria-hidden className="size-3 shrink-0 max-sm:hidden" />
          <SkSpan w="w-20" />
        </>
      }
      status={
        <>
          <ListOrdered
            aria-hidden
            className="mr-5 size-5 shrink-0 text-ink-muted lg:hidden"
          />
          <SkSpan w="w-19" className="max-sm:hidden" />
        </>
      }
      bar={<SkSegments steps={STOP_STEPS} />}
      aside={
        // stop-parts.tsx StopPartsAside, open; data-stop-list places it and
        // the controls as on the page (globals.css, Bleeding lead)
        <div
          data-stop-list
          className="hidden w-64 shrink-0 flex-col border-r border-rule mask-b-from-80% lg:flex"
        >
          <div className="flex shrink-0 items-center gap-1 pt-3 pr-1 pl-5">
            <p className={cn(KICKER, "flex-1")}>In the order it is told</p>
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center text-ink-muted"
            >
              <PanelLeftClose className="size-4" />
            </span>
          </div>
          <div className="space-y-4 px-3 pt-2">
            {STOP_PARTS.map(([lines, items], g) => (
              <div key={g}>
                <div className="px-2 py-0.5">
                  {lines.map((w, i) => (
                    <SkSpan key={i} w={w} />
                  ))}
                </div>
                <div className="mt-1 space-y-0.5">
                  {items.map((w, i) => (
                    <div
                      key={i}
                      className={cn(
                        "flex min-h-9 items-center gap-2 rounded-r-md border-l-3 px-2",
                        g === 0
                          ? "border-ink bg-surface-sunken"
                          : "border-transparent",
                      )}
                    >
                      <span className="grid size-3.5 shrink-0 place-items-center">
                        <span
                          className={cn(
                            g === 0
                              ? "size-1.5 rounded-full bg-ink"
                              : g === 2
                                ? // a check's questions: a small diamond
                                  "size-2 rotate-45 border border-ink-faint"
                                : "size-2.5 rounded-full border border-ink-faint",
                          )}
                        />
                      </span>
                      <SkSpan w={w} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      }
      foot={
        // session-steps.tsx's foot: the stop's line, the narrator's
        // controls (back and on a part from 640) and the sound levels, then
        // Continue, an arrow alone on a phone
        <div className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
          <SkSpan w="w-30 sm:w-46" />
          <span className="flex items-center gap-1.5 justify-self-center">
            <ChevronLeft
              aria-hidden
              className="mx-2.5 size-4 text-ink-faint max-sm:hidden"
            />
            <SkCircle size={36} />
            <ChevronRight
              aria-hidden
              className="mx-2.5 size-4 text-ink-faint max-sm:hidden"
            />
            <span className="grid size-9 place-items-center">
              <SkBlock className="h-3 w-4.5 rounded-sm" />
            </span>
          </span>
          <span
            aria-hidden
            className={cn(
              SK_GO,
              "h-11 w-11 justify-self-end rounded-pill sm:w-46",
            )}
          />
        </div>
      }
    >
      {/* the stop's sketch, bleeding up under the controls; untoned, as
          203 of the paths' 209 sketches are light, so on Ink too the
          controls take the light sketch's ink, and the sketch waits in the
          light (parchment) tone it will most likely have
          (path-stop-skeleton-ink-controls) */}
      <div
        data-bleed
        data-theme="parchment"
        className="relative aspect-[16/9] max-h-[min(25rem,45cqh)] w-full overflow-hidden mask-b-from-50% [html[data-ai-art=off]_&]:hidden"
      >
        <span className="absolute inset-0 bg-ink/[0.035] mask-b-from-50%" />
        <SkScene className="absolute inset-0 h-full" />
      </div>
      <div className="px-5 md:px-8">
        <SkSpan w="w-50" size="title" className="mt-3 justify-center" />
        <div className="relative mt-1.5">
          <span
            aria-hidden
            className={cn(SK, "absolute top-1 left-2 h-20 w-16 rounded-sm")}
          />
          {["w-[93%]", "w-[99%]", "w-[96%]"].map((w, i) => (
            <SkSpan key={i} w={w} size="body" className="ml-22" />
          ))}
          {["w-[94%]", "w-[95%]", "w-[98%]", "w-[28%]"].map((w, i) => (
            <SkSpan
              key={i}
              w={w}
              size="body"
              className={cn(i > 0 && "md:hidden")}
            />
          ))}
        </div>
        <div className="mt-5 border-t border-rule pt-4">
          <SkSpan w="w-48" size="kicker" className="mb-2.5" />
          {[
            "w-[96%]",
            "w-[99%]",
            "w-[92%]",
            "w-[97%]",
            "w-[90%]",
            "w-[95%]",
            "w-[93%]",
          ].map((w, i) => (
            <SkSpan key={i} w={w} size="body" />
          ))}
        </div>
      </div>
    </FocusFrameSkeleton>
  );
}

/**
 * A key idea's opening (/read/<book>/open/<idea>): the book's name is real,
 * as the link says it; the passage, the title in large centred lines, the
 * opening line and the small link to the sources wait over a plain rounded frame for the picture with its
 * enlarge button, and Start reading at the foot.
 */
export function IdeaSkeleton({
  label = "the idea",
  book,
  from,
}: {
  label?: string;
  /** The book's slug, from the link (/read/<book>/open/...). */
  book?: string;
  /** The page being left: the way out turns back to it, as the idea's own
   * close does (useCameFrom). */
  from?: string;
}) {
  const name = book && BOOKS.find((b) => bookSlug(b) === book)?.name;
  return (
    <FocusFrameSkeleton
      label={label}
      leave={{
        href: from ?? (book ? `/read/${book}` : "/read"),
        label: from ? "Turn back" : "Close the idea",
      }}
      caption={
        <>
          {name && <span className="shrink-0">{name} ·</span>}
          <SkSpan w="w-16" />
        </>
      }
      status={
        // where in the idea: empty on a phone, but its gap stays, as the
        // page's does
        <span className="shrink-0">
          <SkSpan w="w-12" className="max-sm:hidden" />
        </span>
      }
      bar={
        <SkSegments
          steps={Array.from({ length: 13 }, () => [1])}
          shortFrom={9}
        />
      }
      foot={
        <span
          aria-hidden
          className={cn(SK_GO, "ml-auto h-11 w-40 rounded-pill")}
        />
      }
    >
      <div className="flex flex-col items-center px-5 pt-3 md:px-8 md:pt-5">
        <SkSpan w="w-40" size="kicker" />
        <div className="mt-1 flex w-full flex-col items-center">
          {["w-56", "w-66"].map((w, i) => (
            <SkSpan key={i} w={w} size="title" className="md:hidden" />
          ))}
          <SkSpan w="w-[46rem]" size="title" className="max-md:hidden" />
        </div>
        <div className="mt-(--space-3) flex w-full max-w-[30rem] flex-col items-center">
          <SkSpan w="w-78" size="lead" />
          <SkSpan w="w-72" size="lead" />
          <SkSpan w="w-66" size="lead" />
        </div>
        <span className="inline-flex min-h-11 items-center gap-1.5 text-ink-muted">
          <Library aria-hidden className="size-3.5" />
          <SkSpan w="w-12" />
        </span>
        <div className="relative mt-6 aspect-[35/24] w-full max-w-[39rem] md:aspect-[3/2]">
          <SkBlock className="absolute inset-0 rounded-md" />
          <SkCircle size={36} className="absolute top-2 right-2" />
        </div>
        <div className="mt-2 flex flex-col items-center">
          {["w-70", "w-68", "w-36"].map((w, i) => (
            <SkSpan key={i} w={w} className="md:hidden" />
          ))}
          <SkSpan w="w-[36rem]" className="max-md:hidden" />
          <SkSpan w="w-32" className="max-md:hidden" />
        </div>
      </div>
    </FocusFrameSkeleton>
  );
}

/**
 * The Path board's stops around the open one: [x from the middle in px, y
 * in %, size] on a phone, then the same on a wide screen, and the width of
 * the name tag under it (none for a stop off the road's end).
 */
const BOARD_STOPS: Array<
  [number, number, number, number, number, number, number?]
> = [
  [-129, 32.2, 52, -331, 34.5, 70, 69],
  [-43, 26.1, 52, -116, 19.6, 70, 101],
  [50, 22.4, 52, 144, 13.8, 70, 46],
  [99, 35, 42, 251, 37.2, 56, 55],
  [140, 47.7, 42, 276, 61.9, 56, 36],
  [-118, 46.6, 52, -224, 57.9, 70, 51],
];

/** A ringed medallion on the board, waiting for its picture. */
function BoardMedallion({
  at: [x, y, s, dx, dy, ds, tag],
  ring = 2,
  className,
}: {
  at: (typeof BOARD_STOPS)[number];
  ring?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "absolute top-(--y) left-[calc(50%+var(--x))] md:top-(--dy) md:left-[calc(50%+var(--dx))]",
        className,
      )}
      style={
        {
          "--x": `${x}px`,
          "--y": `${y}%`,
          "--s": `${s}px`,
          "--dx": `${dx}px`,
          "--dy": `${dy}%`,
          "--ds": `${ds}px`,
        } as CSSProperties
      }
    >
      <span
        className="absolute top-0 left-0 block size-(--s) -translate-1/2 overflow-hidden rounded-full border-surface-raised bg-surface-sunken shadow-raised md:size-(--ds)"
        style={{ borderWidth: ring }}
      >
        <span className={cn(SK_GO, "block size-full")} />
      </span>
      {tag && (
        <span
          className="absolute z-2 top-[calc(var(--s)/2+4px)] left-0 grid h-5 -translate-x-1/2 place-items-center rounded-sm bg-surface-raised md:top-[calc(var(--ds)/2+4px)]"
          style={{ width: tag }}
        >
          <span className={cn(SK, "block h-2 w-[70%] rounded-sm")} />
        </span>
      )}
    </div>
  );
}

/**
 * The Path board (/path): its bar drawn for real (the way out, The Path,
 * All paths, the journey badge), the rewards line, then the board: faint
 * ground, the road out of the open stop, ringed medallions with their name
 * tags, the stop's large medallion and its card; under it the stop numbers
 * and the darker shape where Walk the path lands.
 */
export function BoardSkeleton({ label = "the path" }: { label?: string }) {
  return (
    <Skeleton label={label} className="flex h-dvh flex-col">
      <FocusBar
        leaveHref="/"
        leaveLabel="Leave the Path: back home"
        wide
        corner={<SkCover />}
      >
        <div className="flex min-w-0 items-baseline gap-3">
          <p className="flex min-w-0 items-center gap-1 type-ui-label text-ink-muted">
            <span className="shrink-0">The Path ·</span>
            <SkSpan w="w-17" size="ui" />
          </p>
          <Link
            href="/paths"
            className="shrink-0 type-ui-caption text-ink-muted link-underline hover:text-ink"
          >
            All paths
          </Link>
        </div>
      </FocusBar>
      <div className="-mx-6 flex h-8 shrink-0 items-center justify-center border-b border-rule bg-surface md:-mx-12">
        <SkSpan w="w-58" />
      </div>
      <div className="relative -mx-6 min-h-0 flex-1 overflow-hidden bg-surface-sunken md:-mx-12">
        <svg
          aria-hidden
          viewBox="0 0 600 200"
          preserveAspectRatio="none"
          fill="currentColor"
          className="absolute inset-x-0 bottom-0 h-[36%] w-full text-ink mask-[linear-gradient(to_bottom,transparent,black_45%)] md:h-[48%]"
        >
          <path
            opacity=".05"
            d="M0 50C60 20 110 60 170 74S290 50 340 66 480 20 600 44V200H0Z"
          />
          <path
            opacity=".06"
            d="M0 104C90 76 170 106 250 116S350 120 400 108 520 82 600 100V200H0Z"
          />
          <path
            opacity=".07"
            d="M0 146C80 130 180 144 262 176L250 200H0ZM600 142C520 128 420 146 344 174L362 200H600Z"
          />
        </svg>
        {/* the road out of the open stop */}
        <svg
          aria-hidden
          className="absolute top-[44%] left-1/2 size-px overflow-visible fill-none"
        >
          {["M50 -30Q130 -78 215 -26", "M98 -36Q360 -150 640 0L1000 193"].map(
            (d, i) => (
              <g key={d} className={i ? "max-md:hidden" : "md:hidden"}>
                <path d={d} className="stroke-rule-strong" strokeWidth={20} />
                <path
                  d={d}
                  className="stroke-surface-raised"
                  strokeWidth={17}
                />
              </g>
            ),
          )}
        </svg>
        {BOARD_STOPS.map((at, i) => (
          <BoardMedallion key={i} at={at} />
        ))}
        <BoardMedallion
          at={[0, 44, 132, 0, 43.9, 213]}
          ring={7}
          className="z-1"
        />
        {/* the stop's card: on passport paper in both themes, as
            path-journey.tsx draws it, its stamp and Play side by side */}
        <div
          data-theme="parchment"
          className="absolute top-[57.8%] left-1/2 w-[min(21.3rem,calc(100%-2rem))] -translate-x-1/2 rounded-md border border-rule bg-(--paper) px-5 pt-2.5 pb-2 shadow-raised md:top-[62.5%]"
          style={{ "--paper": PAPER } as CSSProperties}
        >
          <SkSpan w="w-41" size="kicker" className="justify-center" />
          <span
            aria-hidden
            className="mt-1 flex h-[1lh] items-center justify-center font-read text-2xl leading-tight sm:text-3xl"
          >
            <span className={cn(SK, "block h-[0.62em] w-49 rounded-sm")} />
          </span>
          <div className="mx-auto mt-2 flex w-fit max-w-full items-center gap-3 border-t border-rule pt-2">
            {/* the text column shrinks on a narrow phone (320), so Play
                stays inside the card */}
            <span className="flex min-w-0 items-center gap-2">
              <SkCircle size={56} />
              <span className="min-w-0 flex-1">
                <SkSpan w="w-full max-w-20" />
                <SkSpan w="w-44 max-w-full" />
              </span>
            </span>
            <SkCircle size={44} />
          </div>
        </div>
      </div>
      {/* path-journey.tsx's foot: the open stop's dot in the middle, the
          next ones to its right, an arrow each side; Walk the path under */}
      <div className="relative -mx-6 shrink-0 border-t border-rule bg-surface-raised px-4 py-4 sm:px-6 md:-mx-12">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          {[ChevronLeft, ChevronRight].map((Icon, i) => (
            <span
              key={i}
              aria-hidden
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-full border border-rule-strong text-ink-faint",
                i ? "order-3" : "order-1",
              )}
            >
              <Icon className="size-5" />
            </span>
          ))}
          <span className="order-2 grid min-w-0 flex-1 grid-cols-[1fr_auto_1fr] items-center gap-1 py-1.5 sm:gap-1.5">
            <span />
            <span
              className={cn(
                SK_GO,
                "mx-1 size-6 scale-125 rounded-full sm:size-7",
              )}
            />
            <span className="flex items-center gap-1 sm:gap-1.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <Fragment key={i}>
                  {i === 4 && (
                    <span className="px-0.5 font-ui text-xs text-ink-faint">
                      …
                    </span>
                  )}
                  <span
                    className={cn(
                      SK,
                      "block size-6 shrink-0 rounded-full sm:size-7",
                      (i === 2 || i === 3) && "max-sm:hidden",
                    )}
                  />
                </Fragment>
              ))}
            </span>
          </span>
        </div>
        <div className="mt-4 flex justify-center">
          <span aria-hidden className={cn(SK_GO, "h-14 w-50 rounded-pill")} />
        </div>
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
