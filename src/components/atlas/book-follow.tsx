"use client";

/**
 * "Follow a book" on the Atlas: a chooser of books, and the side card that
 * steps through the chosen one chapter by chapter, with the chapter's key
 * events and the places it names. The map's own layers are in book-layers.ts.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Swords,
} from "lucide-react";
import { Ring } from "./atlas-panel";
import type { AtlasBook, AtlasBookRef } from "./types";
import { bibleHref } from "@/lib/bible/bible-href";
import { cn } from "@/lib/cn";

/** A native select of every book, ours first. */
export function BookPicker({
  books,
  value,
  onPick,
  className,
}: {
  books: AtlasBookRef[];
  value: string | null;
  onPick: (id: string) => void;
  className?: string;
}) {
  const ours = books.filter((b) => b.ours);
  const rest = books.filter((b) => !b.ours);
  return (
    <label
      className={cn(
        "relative inline-flex h-9 items-center gap-1.5 rounded-full px-3 type-ui-caption focus-within:outline-2 focus-within:outline-focus",
        value
          ? "bg-ink text-page"
          : "border border-rule-strong text-ink hover:bg-surface-sunken",
        className,
      )}
    >
      <BookOpen aria-hidden className="size-4 shrink-0" />
      <span className="sr-only">Follow a book</span>
      <select
        value={value ?? ""}
        onChange={(e) => e.target.value && onPick(e.target.value)}
        className="cursor-pointer appearance-none bg-transparent pr-1 outline-none"
      >
        <option value="" disabled>
          Follow a book
        </option>
        {ours.length > 0 && (
          <optgroup label="In Myrtle so far">
            {ours.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="Every book">
          {rest.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  );
}

const STEP_MS = 3500;

/** The side card: one chapter of the book, its events and places. */
export function BookDetail({
  book,
  chapter,
  at,
  heading,
  onChapter,
  onAt,
  onPlace,
}: {
  book: AtlasBook;
  chapter: number;
  /** The place or event marked on the map. */
  at: string | null;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onChapter: (n: number) => void;
  /** Marks a place (index id) or event on the map. */
  onAt: (id: string) => void;
  /** Opens one of our own places' cards. */
  onPlace: (id: string) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const last = book.chapters;
  // one chapter on, a few seconds after the last; it stops at the end
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(
      () => (chapter >= last ? setPlaying(false) : onChapter(chapter + 1)),
      STEP_MS,
    );
    return () => clearTimeout(t);
  }, [playing, chapter, last, onChapter]);

  const events = book.events.filter((e) => e.chapter === chapter);
  const places = book.places
    .filter((p) => p.verses[chapter])
    .sort((a, b) => a.verses[chapter][0] - b.verses[chapter][0]);
  const head = book.heads[chapter - 1];
  const control =
    "inline-flex h-8 items-center gap-1 rounded-full border border-rule-strong px-2.5 type-ui-caption text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent";
  const row =
    "w-full rounded-md px-2 py-1.5 text-left hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus";

  return (
    <div
      onKeyDown={(e) => {
        if (e.target instanceof HTMLInputElement) return;
        if (e.key === "ArrowRight" && chapter < last) onChapter(chapter + 1);
        else if (e.key === "ArrowLeft" && chapter > 1) onChapter(chapter - 1);
        else return;
        e.preventDefault();
      }}
    >
      <p className="flex items-center gap-1.5 type-ui-overline text-ink-muted">
        <BookOpen aria-hidden className="size-3.5" />
        Following {book.name}
      </p>
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-reading text-2xl leading-tight text-ink focus:outline-none"
      >
        {book.name} {chapter}
      </h2>
      {head && (
        <p className="mt-0.5 font-reading text-[1.0625rem] text-ink-muted italic">
          {head}
        </p>
      )}

      <div
        role="group"
        aria-label="Step through the chapters"
        className="mt-(--space-3) flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => onChapter(chapter - 1)}
          disabled={chapter <= 1}
          className={control}
          aria-label="Previous chapter"
        >
          <ChevronLeft aria-hidden className="size-4" />
        </button>
        {last > 1 && (
          <button
            type="button"
            onClick={() => {
              if (!playing && chapter >= last) onChapter(1);
              setPlaying(!playing);
            }}
            className={cn(
              control,
              "border-ink bg-ink px-3 text-page hover:bg-ink/85",
            )}
          >
            {playing ? (
              <Pause aria-hidden className="size-3.5" />
            ) : (
              <Play aria-hidden className="size-3.5" />
            )}
            {playing ? "Pause" : chapter >= last ? "Play" : "Play on"}
          </button>
        )}
        <button
          type="button"
          onClick={() => onChapter(chapter + 1)}
          disabled={chapter >= last}
          className={control}
          aria-label="Next chapter"
        >
          <ChevronRight aria-hidden className="size-4" />
        </button>
        <span className="ml-auto type-ui-caption text-ink-muted tabular-nums">
          Chapter {chapter} of {last}
        </span>
      </div>
      {last > 1 && (
        <input
          type="range"
          min={1}
          max={last}
          value={chapter}
          onChange={(e) => onChapter(Number(e.target.value))}
          aria-label="Chapter"
          className="mt-(--space-2) w-full accent-(--color-ink)"
        />
      )}
      <p className="sr-only" aria-live="polite">
        {book.name} {chapter}
        {head && `: ${head}`}
      </p>

      {events.length > 0 && (
        <section className="mt-(--space-4)">
          <h3 className="type-ui-overline text-ink-muted">Key events</h3>
          <ul className="mt-(--space-1)">
            {events.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => onAt(e.id)}
                  aria-pressed={at === e.id}
                  className={cn(row, at === e.id && "bg-ink/5")}
                >
                  <span className="flex items-center gap-2 font-reading text-[1.0625rem] text-ink">
                    <Swords aria-hidden className="size-3.5 shrink-0" />
                    {e.title}
                  </span>
                  <span className="mt-0.5 block type-ui-body text-ink-muted">
                    {e.text}
                  </span>
                  <span className="mt-0.5 block type-ui-caption text-ink-muted">
                    {e.refLabel} · {e.name}
                    {e.confidence !== "certain" && ", location approximate"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-(--space-4)">
        <h3 className="type-ui-overline text-ink-muted">
          Places named in this chapter
        </h3>
        {places.length ? (
          <ul className="mt-(--space-1)">
            {places.map((p) => {
              const vs = p.verses[chapter];
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => (p.ours ? onPlace(p.ours) : onAt(p.id))}
                    aria-pressed={at === p.id}
                    className={cn(
                      row,
                      "flex items-start gap-2",
                      at === p.id && "bg-ink/5",
                    )}
                  >
                    <span className="mt-1.5">
                      <Ring confidence={p.confidence} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-reading text-[1.0625rem] text-ink">
                        {p.name}
                        {p.ours && (
                          <span className="ml-1.5 type-ui-caption text-ink-muted">
                            Open its card
                          </span>
                        )}
                      </span>
                      {p.brief && (
                        <span className="block type-ui-body text-ink-muted">
                          {p.brief}
                        </span>
                      )}
                      <span className="block type-ui-caption text-ink-muted">
                        {vs.length > 1 ? "Verses" : "Verse"} {vs.join(", ")}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-(--space-1) type-ui-body text-ink-muted">
            This chapter names no place we can pin. The faint dots are the
            places named before it.
          </p>
        )}
      </section>

      {book.events.length === 0 && (
        <p className="mt-(--space-3) type-ui-caption text-ink-muted">
          The key events for {book.name} are still to come. The places are from
          the index of names (STEPBible and OpenBible).
        </p>
      )}

      <Link
        href={bibleHref(book.osis, chapter)}
        className="mt-(--space-4) inline-flex items-center gap-1.5 rounded-full border border-rule-strong px-3 py-1.5 type-ui-caption text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus"
      >
        <BookOpen aria-hidden className="size-3.5" />
        Read {book.name} {chapter}
      </Link>
    </div>
  );
}
