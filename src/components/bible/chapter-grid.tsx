"use client";
/**
 * A book's chapters as a grid of numbers, each opening it in the reader, and
 * showing how far the reader has got: a chapter marked read is filled in, one
 * opened but not yet marked has a firmer outline, and the one opened last is
 * ringed. With `summary`, a line above counts them. With `fit` (the opened
 * book's page) it never makes the page scroll: it shows as many rows as fit,
 * and when the chapters run past them the last place is a stack, "+N", that
 * lays out the rest, as the deck of cards beside it does (Rob, 2026-12-07).
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Headphones } from "lucide-react";
import { BOOK_BY_OSIS, bookSlug } from "@/lib/bible/books";
import { bibleHref } from "@/lib/bible/bible-href";
import { useProgress } from "@/lib/progress/hooks";
import { chaptersRead, chaptersOpened } from "@/lib/progress/rules";
import { passedChapters, type ChapterQuizRef } from "@/lib/progress/chapters";
import { cn } from "@/lib/cn";
import { listenTo } from "@/lib/mini-reader";

export function ChapterGrid({
  osis,
  size = "sm",
  summary = false,
  quizzes,
  current,
  onPick,
  fit = false,
  className,
}: {
  osis: string;
  /** Show only the rows that fit on the book page, then a "+N" stack. */
  fit?: boolean;
  /** The chapter being read, when the grid is in the reader. */
  current?: number;
  /** A chapter chosen. */
  onPick?: () => void;
  /** The book's chapter quizzes: a chapter whose quiz is passed gets a tick. */
  quizzes?: ChapterQuizRef[];
  /** "sm" for the long list on /bible, "lg" inside a book. */
  size?: "sm" | "lg";
  /** Count the chapters read and opened above the grid. */
  summary?: boolean;
  className?: string;
}) {
  const { book, read, opened, last } = useChapterProgress(osis);
  const progress = useProgress();
  const passed =
    progress && quizzes?.length
      ? passedChapters(progress, quizzes)
      : new Map<number, number>();
  const total = book?.chapters ?? 0;
  const [fitRef, room] = useFit(fit ? total : 0);
  const [all, setAll] = useState(false);
  const cut = fit && !all && room !== null && room < total;
  const shown = cut ? Math.max(1, room! - 1) : total;
  if (!book) return null;
  const started = read.size > 0 || opened.size > 0;

  return (
    <div className={className}>
      {summary && (
        <div className="mb-(--space-4) font-ui">
          <p className="flex items-baseline justify-between gap-3 text-sm tabular-nums">
            <span className="text-ink">
              {read.size === 0
                ? `${book.chapters} ${book.chapters === 1 ? "chapter" : "chapters"} to read`
                : read.size === book.chapters
                  ? `Every chapter read: ${read.size} of ${book.chapters}`
                  : `${read.size} of ${book.chapters} chapters read`}
            </span>
            {quizzes?.length ? (
              <span className="ml-auto text-xs text-ink-muted">
                {passed.size} of {quizzes.length} checks passed
              </span>
            ) : null}
            {last > 0 && (
              <Link
                href={bibleHref(book.osis, last)}
                className="text-xs text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink"
              >
                Pick up at chapter {last}
              </Link>
            )}
          </p>
          <div
            aria-hidden
            className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink/10"
          >
            <div
              className="h-full rounded-full bg-ink transition-[width] duration-500"
              style={{ width: `${(read.size / book.chapters) * 100}%` }}
            />
          </div>
        </div>
      )}
      <ol
        ref={fitRef}
        aria-label={`${book.name} chapters`}
        className="flex flex-wrap gap-1"
      >
        {Array.from({ length: shown }, (_, i) => {
          const n = i + 1;
          const state = read.has(n) ? "read" : opened.has(n) ? "opened" : "new";
          return (
            <li key={n}>
              <Link
                href={bibleHref(book.osis, n)}
                onClick={onPick}
                aria-current={n === current ? "page" : undefined}
                aria-label={`${book.name} ${n}${
                  state === "read"
                    ? ", read"
                    : state === "opened"
                      ? ", opened"
                      : ""
                }${passed.has(n) ? ", check passed" : ""}${
                  n === last ? ", opened last" : ""
                }`}
                className={cn(
                  "relative inline-flex items-center justify-center rounded-sm font-sans tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                  size === "lg" ? "size-10 border text-sm" : "size-7 text-xs",
                  state === "read" &&
                    "border-ink bg-ink text-on-ink hover:bg-ink/85",
                  state === "opened" &&
                    (size === "lg"
                      ? "border-ink-muted bg-surface-raised text-ink hover:border-ink"
                      : "bg-ink/10 text-ink hover:bg-ink/15"),
                  state === "new" &&
                    (size === "lg"
                      ? "border-rule text-ink-muted hover:border-ink hover:bg-ink/5 hover:text-ink"
                      : "text-ink-muted hover:bg-ink/5 hover:text-ink"),
                  // here: underlined in the accent; else the one opened last, ringed
                  n === current
                    ? "underline decoration-2 decoration-(--speech) underline-offset-3 ring-2 ring-(--speech) ring-offset-2 ring-offset-surface-raised"
                    : n === last &&
                        "ring-2 ring-ink ring-offset-2 ring-offset-page",
                )}
              >
                {n}
                {passed.has(n) && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute -top-1 -right-1 grid place-items-center rounded-full bg-page text-ink ring-1 ring-ink",
                      size === "lg" ? "size-4" : "size-3",
                    )}
                  >
                    <Check
                      className={size === "lg" ? "size-3" : "size-2"}
                      strokeWidth={3}
                    />
                  </span>
                )}
              </Link>
            </li>
          );
        })}
        {cut && (
          <li>
            <button
              type="button"
              onClick={() => setAll(true)}
              aria-label={`Show the other ${total - shown} chapters`}
              className={cn(
                "deck-stack inline-flex items-center justify-center rounded-sm border border-rule-strong bg-surface-raised font-sans text-ink tabular-nums transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                size === "lg" ? "size-10 text-xs" : "size-7 text-[0.625rem]",
              )}
            >
              +{total - shown}
            </button>
          </li>
        )}
      </ol>
      {summary && started && (
        <p
          aria-hidden
          className="mt-(--space-3) flex flex-wrap items-center gap-x-4 gap-y-1 font-ui text-xs text-ink-muted"
        >
          <Key className="border-ink bg-ink" label="Read" />
          <Key className="border-ink-muted bg-surface-raised" label="Opened" />
          <Key className="border-rule" label="Not yet" />
          {current ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-3 rounded-[2px] ring-2 ring-(--speech)" />
              Here
            </span>
          ) : null}
          {quizzes?.length ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="grid size-3 place-items-center rounded-full ring-1 ring-ink">
                <Check className="size-2" strokeWidth={3} />
              </span>
              Check passed
            </span>
          ) : null}
        </p>
      )}
    </div>
  );
}

/** A book's chapters read and opened, and the one opened last (0 if none). */
function useChapterProgress(osis: string) {
  const progress = useProgress();
  const book = BOOK_BY_OSIS.get(osis);
  const slug = book ? bookSlug(book) : "";
  const read: Set<number> =
    (progress && chaptersRead(progress).get(slug)) || new Set();
  const opened: Map<number, number> = progress
    ? chaptersOpened(progress, slug)
    : new Map();
  let last = 0;
  let lastAt = 0;
  for (const [c, at] of opened) if (at > lastAt) [last, lastAt] = [c, at];
  return { book, read, opened, last };
}

/**
 * The way into a book's text: chapter 1 to begin with, then the chapter
 * opened last ("Continue at chapter 6").
 */
export function ChapterStart({
  osis,
  className,
}: {
  osis: string;
  className?: string;
}) {
  const { book, last } = useChapterProgress(osis);
  if (!book) return null;
  return (
    <Link href={bibleHref(book.osis, last || 1)} className={className}>
      {last ? `Continue at chapter ${last}` : "Start at chapter 1"}
      <ArrowRight aria-hidden className="size-4" />
    </Link>
  );
}

/**
 * Listening to a book from its page: the chapter opened last, else the first
 * read aloud, in the mini reader while the reader stays where they are. Only
 * chapters with a reading count; with none, no button.
 */
export function ChapterListen({
  osis,
  narrated,
  className,
}: {
  osis: string;
  /** The book's chapters that have a reading (BSB), in order. */
  narrated: number[];
  className?: string;
}) {
  const { book, last } = useChapterProgress(osis);
  if (!book || narrated.length === 0) return null;
  const n = narrated.includes(last) ? last : narrated[0];
  return (
    <button
      type="button"
      onClick={() => listenTo(bookSlug(book), n)}
      className={className}
    >
      <Headphones aria-hidden className="size-4" />
      Listen
      <span className="sr-only">
        {" "}
        to {book.name} {n}
      </span>
    </button>
  );
}

function Key({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={cn("size-3 rounded-[2px] border", className)} />
      {label}
    </span>
  );
}

/**
 * How many chapters fit between the grid's top and the foot of the book page
 * it sits on, leaving room for what follows the grid on that page; null where
 * the page grows instead (phones), or when not fitting at all (count 0).
 */
function useFit(count: number) {
  const ref = useRef<HTMLOListElement>(null);
  const [room, setRoom] = useState<number | null>(null);
  useEffect(() => {
    const ol = ref.current;
    const page = ol?.closest<HTMLElement>(".book-page");
    if (!count || !ol || !page) return;
    const wide = matchMedia("(min-width: 48rem)");
    const measure = () => {
      const cell = ol.querySelector("li");
      if (!wide.matches || !cell) return setRoom(null);
      const gap = parseFloat(getComputedStyle(ol).rowGap) || 0;
      const box = cell.getBoundingClientRect();
      const olBox = ol.getBoundingClientRect();
      const foot =
        page.getBoundingClientRect().bottom -
        parseFloat(getComputedStyle(page).paddingBottom);
      // what sits below the grid on the page (its key, the book test link)
      const end = page.lastElementChild?.getBoundingClientRect().bottom ?? 0;
      const tail = Math.max(0, end - olBox.bottom);
      const cols = Math.max(
        1,
        Math.floor((olBox.width + gap) / (box.width + gap)),
      );
      const rows = Math.max(
        1,
        Math.floor((foot - tail - olBox.top + gap) / (box.height + gap)),
      );
      setRoom(rows * cols);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(page);
    wide.addEventListener("change", measure);
    return () => {
      ro.disconnect();
      wide.removeEventListener("change", measure);
    };
  }, [count]);
  return [ref, room] as const;
}
