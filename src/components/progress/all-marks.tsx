"use client";
/**
 * My Journey's Notes and highlights (Rob, 2026-12-07): every verse the reader
 * has kept, with its words, its highlight and its note, book by book in Bible
 * order or newest first. Each one goes to its chapter and opens the verse
 * there (verse-menu.tsx reads #mark-N). The marks live in the browser; the
 * verse text comes a chapter at a time from /api/verses.
 */
import Link from "next/link";
import { Bookmark, Highlighter, NotebookPen } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import {
  liveMarks,
  type MarkRecord,
  type ProgressState,
} from "@/lib/progress/model";
import { readTranslation } from "@/lib/translation";
import { TONE_NAMES } from "@/components/bible/verse-menu";
import { cn } from "@/lib/cn";

type Kind = "all" | "notes" | "highlights" | "saved";
type Order = "bible" | "newest";
/** "Gen 1" → { 1: "In the beginning…" } */
type Texts = Record<string, Record<string, string> | "failed">;

const BOOK_BY_SLUG = new Map(BOOKS.map((b) => [bookSlug(b), b]));
const BOOK_INDEX = new Map(BOOKS.map((b, i) => [bookSlug(b), i]));

const isKind = (m: MarkRecord, k: Kind) =>
  k === "all" ||
  (k === "notes" && !!m.note) ||
  (k === "highlights" && !!m.tone) ||
  (k === "saved" && !m.note && !m.tone);

export function AllMarks({ progress }: { progress: ProgressState }) {
  const marks = useMemo(
    () => liveMarks(progress).filter((m) => BOOK_BY_SLUG.has(m.book)),
    [progress],
  );
  const [kind, setKind] = useState<Kind>("all");
  const [order, setOrder] = useState<Order>("bible");
  const texts = useVerseTexts(marks);

  if (!marks.length)
    return (
      <p className="max-w-prose font-ui text-ink-muted">
        Nothing kept yet. While you read, tap a verse to highlight it, write a
        note or save it, and it will be here.
      </p>
    );

  const shown = marks.filter((m) => isKind(m, kind));
  const count = (k: Kind) => marks.filter((m) => isKind(m, k)).length;
  const kinds: Array<[Kind, string]> = [
    ["all", "All"],
    ["notes", "Notes"],
    ["highlights", "Highlights"],
    ["saved", "Saved"],
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {kinds
            .filter(([k]) => k === "all" || count(k) > 0)
            .map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-1.5 rounded-pill border px-4 font-ui text-sm transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                  kind === k
                    ? "border-ink bg-ink text-surface-raised"
                    : "border-rule-strong text-ink-muted hover:text-ink",
                )}
              >
                {label}
                <span className="tabular-nums opacity-70">{count(k)}</span>
              </button>
            ))}
        </div>
        <label className="flex items-center gap-2 font-ui text-sm text-ink-muted">
          Order
          <select
            value={order}
            onChange={(e) => setOrder(e.target.value as Order)}
            className="h-11 rounded-lg border border-rule-strong bg-surface-raised px-3 text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            <option value="bible">Bible order</option>
            <option value="newest">Newest first</option>
          </select>
        </label>
      </div>

      {order === "newest" ? (
        <ul className="mt-8 space-y-4">
          {[...shown]
            .sort((a, b) => b.at - a.at)
            .map((m) => (
              <li key={m.id}>
                <MarkCard m={m} texts={texts} withBook />
              </li>
            ))}
        </ul>
      ) : (
        <div className="mt-8 space-y-12">
          {groupByBook(shown).map(([book, list]) => (
            <section key={book.osis} aria-labelledby={`marks-${book.osis}`}>
              <h2
                id={`marks-${book.osis}`}
                className="flex items-baseline gap-3 border-b border-rule pb-2 font-reading text-2xl"
              >
                {book.name}
                <span className="font-ui text-sm text-ink-muted tabular-nums">
                  {list.length}
                </span>
              </h2>
              <ul className="mt-4 space-y-4">
                {list.map((m) => (
                  <li key={m.id}>
                    <MarkCard m={m} texts={texts} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function groupByBook(marks: MarkRecord[]) {
  const by = new Map<string, MarkRecord[]>();
  for (const m of marks) by.set(m.book, [...(by.get(m.book) ?? []), m]);
  return [...by]
    .sort(([a], [b]) => BOOK_INDEX.get(a)! - BOOK_INDEX.get(b)!)
    .map(([slug, list]) => [BOOK_BY_SLUG.get(slug)!, list] as const);
}

const span = (m: MarkRecord) =>
  m.from === m.to ? `${m.from}` : `${m.from}–${m.to}`;

const DATE = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
});
const when = (day: string) => DATE.format(new Date(`${day}T12:00:00`));

function MarkCard({
  m,
  texts,
  withBook,
}: {
  m: MarkRecord;
  texts: Texts;
  withBook?: boolean;
}) {
  const book = BOOK_BY_SLUG.get(m.book)!;
  const ch = texts[`${book.osis} ${m.chapter}`];
  const verses =
    ch && typeof ch === "object"
      ? Array.from({ length: m.to - m.from + 1 }, (_, i) => m.from + i)
          .filter((v) => ch[v])
          .map((v) => [v, ch[v]] as const)
      : null;
  const Icon = m.note ? NotebookPen : m.tone ? Highlighter : Bookmark;
  const what = m.note
    ? "Note"
    : m.tone
      ? `Highlighted in ${TONE_NAMES[m.tone].toLowerCase()}`
      : "Saved";

  return (
    <Link
      href={`${bibleHref(book.osis, m.chapter)}#mark-${m.from}`}
      className="group block rounded-lg border border-rule bg-surface-raised px-5 py-4 shadow-raised transition-colors hover:border-rule-strong focus-visible:outline-2 focus-visible:outline-focus sm:px-6 sm:py-5"
    >
      <span className="flex items-center justify-between gap-3 font-ui text-sm">
        <span className="font-medium text-ink">
          {withBook ? `${book.name} ` : ""}
          {m.chapter}:{span(m)}
        </span>
        <span className="flex items-center gap-1.5 text-ink-muted">
          <Icon aria-hidden className="size-3.5" strokeWidth={1.75} />
          <span className="sr-only">{what}, </span>
          {when(m.day)}
        </span>
      </span>

      {verses ? (
        <span className="mt-2 line-clamp-5 block font-reading text-lg leading-relaxed text-ink">
          {verses.map(([v, text], i) => (
            <span key={v}>
              {verses.length > 1 && (
                <sup className="mr-0.5 font-ui text-[0.6em] text-ink-muted">
                  {v}
                </sup>
              )}
              <span
                className={cn(
                  m.tone && "rounded-sm box-decoration-clone px-0.5",
                )}
                style={
                  m.tone ? { background: `var(--mark-${m.tone})` } : undefined
                }
              >
                {text}
              </span>
              {i < verses.length - 1 ? " " : ""}
            </span>
          ))}
        </span>
      ) : ch === "failed" ? null : (
        <span aria-hidden className="mt-3 block space-y-2">
          <span className="block h-3.5 w-full rounded bg-surface-sunken" />
          <span className="block h-3.5 w-2/3 rounded bg-surface-sunken" />
        </span>
      )}

      {m.note && (
        <span className="mt-3 flex gap-2.5 rounded-md bg-surface-sunken px-3 py-2.5 font-ui text-sm text-ink">
          <NotebookPen
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-ink-muted"
            strokeWidth={1.75}
          />
          <span className="whitespace-pre-line">{m.note}</span>
        </span>
      )}
    </Link>
  );
}

/** The words of each marked chapter, fetched once per chapter. */
function useVerseTexts(marks: MarkRecord[]) {
  const [texts, setTexts] = useState<Texts>({});
  const asked = useRef(new Set<string>());
  const wantKey = [
    ...new Set(
      marks.map((m) => `${BOOK_BY_SLUG.get(m.book)!.osis} ${m.chapter}`),
    ),
  ].join("|");

  useEffect(() => {
    const tr = readTranslation().toLowerCase();
    for (const k of wantKey ? wantKey.split("|") : []) {
      if (asked.current.has(k)) continue;
      asked.current.add(k);
      const [osis, ch] = k.split(" ");
      fetch(`/api/verses/${tr}/${osis.toLowerCase()}/${ch}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((v: Record<string, string>) =>
          setTexts((t) => ({ ...t, [k]: v })),
        )
        .catch(() => setTexts((t) => ({ ...t, [k]: "failed" })));
    }
  }, [wantKey]);

  return texts;
}
