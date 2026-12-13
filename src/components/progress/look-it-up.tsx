"use client";

import { BookOpen, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { AllMarks } from "@/components/progress/all-marks";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { cn } from "@/lib/cn";
import { useProgress } from "@/lib/progress/hooks";
import { readTranslation } from "@/lib/translation";

type Tab = "bible" | "journal";
type Verses = Record<string, string> | "loading" | "failed";

/**
 * A pane to look things up during a review (Rob, 2026-12-13: "for the
 * reviews, we should allow a context pane with their notes, highlights, and
 * bookmarks and a bible reader for them to look things up as needed"). Tests
 * have none: a test asks what the reader remembers.
 */
export function LookItUp({
  book,
  chapter = 1,
  className,
}: {
  /** The book to open at, by slug: the one the current question is from. */
  book?: string;
  chapter?: number;
  className?: string;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [tab, setTab] = useState<Tab>("bible");
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => box.current?.showModal()}
        className={cn(
          "inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-rule-strong px-4 font-ui text-sm text-ink hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          className,
        )}
      >
        <BookOpen aria-hidden className="size-4" />
        Look it up
      </button>
      <dialog
        ref={box}
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className={cn(
          "fixed inset-x-0 top-auto bottom-0 m-0 h-[85dvh] w-full max-w-none flex-col overflow-hidden rounded-t-2xl border border-rule bg-surface-raised p-0 text-left text-ink shadow-card open:flex backdrop:bg-black/25",
          "sm:inset-y-0 sm:right-0 sm:left-auto sm:h-dvh sm:max-h-none sm:w-[30rem] sm:rounded-none sm:rounded-l-2xl",
        )}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-rule py-1 pr-2 pl-5">
          <h2 id={titleId} className="flex-1 type-ui-heading">
            Look it up
          </h2>
          <button
            type="button"
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
            aria-label="Close and go back to the review"
            className="grid size-11 place-items-center rounded-full text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <div
          role="tablist"
          aria-label="What to look in"
          className="flex shrink-0 gap-1 border-b border-rule px-3"
        >
          {(
            [
              ["bible", "The Bible"],
              ["journal", "My notes and highlights"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "min-h-11 border-b-2 px-3 font-ui text-sm",
                tab === id
                  ? "border-ink text-ink"
                  : "border-transparent text-ink-muted hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-6">
          {tab === "bible" ? (
            <BibleLookup
              key={`${book}-${chapter}`}
              book={book}
              chapter={chapter}
            />
          ) : (
            <Journal />
          )}
        </div>
      </dialog>
    </>
  );
}

function Journal() {
  const progress = useProgress();
  if (!progress)
    return <p className="font-ui text-sm text-ink-muted">Loading…</p>;
  return <AllMarks progress={progress} />;
}

function BibleLookup({ book, chapter }: { book?: string; chapter: number }) {
  const first = BOOKS.find((b) => bookSlug(b) === book) ?? BOOKS[0];
  const [osis, setOsis] = useState(first.osis);
  const [ch, setCh] = useState(Math.min(chapter, first.chapters));
  const [verses, setVerses] = useState<Verses>("loading");
  const info = BOOKS.find((b) => b.osis === osis)!;

  useEffect(() => {
    let live = true;
    fetch(
      `/api/verses/${readTranslation().toLowerCase()}/${osis.toLowerCase()}/${ch}`,
    )
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((v: Record<string, string>) => live && setVerses(v))
      .catch(() => live && setVerses("failed"));
    return () => {
      live = false;
    };
  }, [osis, ch]);

  const go = (o: string, c: number) => {
    setVerses("loading");
    setOsis(o);
    setCh(c);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="look-book">
          Book
        </label>
        <select
          id="look-book"
          value={osis}
          onChange={(e) => go(e.target.value, 1)}
          className="min-h-11 rounded-lg border border-rule-strong bg-surface px-3 font-ui text-sm"
        >
          {BOOKS.map((b) => (
            <option key={b.osis} value={b.osis}>
              {b.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="look-chapter">
          Chapter
        </label>
        <select
          id="look-chapter"
          value={ch}
          onChange={(e) => go(osis, Number(e.target.value))}
          className="min-h-11 rounded-lg border border-rule-strong bg-surface px-3 font-ui text-sm"
        >
          {Array.from({ length: info.chapters }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              Chapter {n}
            </option>
          ))}
        </select>
        <span className="ml-auto flex gap-1">
          <button
            type="button"
            disabled={ch <= 1}
            onClick={() => go(osis, ch - 1)}
            aria-label="Previous chapter"
            className="min-h-11 rounded-lg px-3 font-ui text-sm text-ink-muted hover:text-ink disabled:opacity-40"
          >
            ‹
          </button>
          <button
            type="button"
            disabled={ch >= info.chapters}
            onClick={() => go(osis, ch + 1)}
            aria-label="Next chapter"
            className="min-h-11 rounded-lg px-3 font-ui text-sm text-ink-muted hover:text-ink disabled:opacity-40"
          >
            ›
          </button>
        </span>
      </div>
      <h3 className="mt-5 type-headline-s">
        {info.name} {ch}
      </h3>
      {verses === "loading" ? (
        <p className="mt-3 font-ui text-sm text-ink-muted">Loading…</p>
      ) : verses === "failed" ? (
        <p className="mt-3 font-ui text-sm text-ink-muted">
          This chapter didn&apos;t load. Try again in a moment.
        </p>
      ) : (
        <p className="mt-3 font-reading text-lg leading-relaxed">
          {Object.entries(verses).map(([n, text]) => (
            <span key={n}>
              <sup className="mr-0.5 font-sans text-[0.6em] font-semibold text-ink-muted tabular-nums">
                {n}
              </sup>
              {text}{" "}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
