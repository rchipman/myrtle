"use client";
/**
 * The reader's own highlights and notes (Rob, 2026-12-07: "my notes and
 * highlights should show up in the context panel for the chapter and in the
 * prologue of the book"). In the chapter panel a row opens the verse menu on
 * that run; in a book's prologue a row goes to the chapter and opens it
 * there (verse-menu.tsx reads #mark-N). Nothing shows until there is a mark.
 */
import { NotebookPen } from "lucide-react";
import Link from "@/components/myrtle/link";
import { bibleHref } from "@/lib/bible/bible-href";
import { useProgress } from "@/lib/progress/hooks";
import { liveMarks, type MarkRecord } from "@/lib/progress/model";
import { OPEN_AT, TONE_NAMES } from "./verse-menu";

export function MyMarks({
  book,
  osis,
  chapter,
  heading,
  className,
}: {
  /** The marks' book slug (bookSlug: "genesis"). */
  book: string;
  osis: string;
  /** One chapter (the panel), or the whole book (the prologue). */
  chapter?: number;
  heading: string;
  className?: string;
}) {
  const progress = useProgress();
  // null until the store has loaded in the browser
  const marks = (progress ? liveMarks(progress) : []).filter(
    (m) => m.book === book && (chapter === undefined || m.chapter === chapter),
  );
  if (!marks.length) return null;
  return (
    <section className={className}>
      <h3 className="type-ui-heading text-ink">
        {heading} ({marks.length})
      </h3>
      <ul className="mt-2 space-y-1">
        {marks.map((m) => {
          const where =
            chapter === undefined
              ? `${m.chapter}:${span(m)}`
              : `Verse${m.from === m.to ? "" : "s"} ${span(m)}`;
          const body = <Row m={m} where={where} />;
          const cls =
            "-mx-2 flex w-[calc(100%+1rem)] gap-3 rounded-md px-2 py-1.5 text-left hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus";
          return (
            <li key={m.id}>
              {chapter === undefined ? (
                <Link
                  href={`${bibleHref(osis, m.chapter)}#mark-${m.from}`}
                  className={cls}
                >
                  {body}
                </Link>
              ) : (
                <button
                  type="button"
                  className={cls}
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent(OPEN_AT, { detail: { v: m.from } }),
                    )
                  }
                >
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const span = (m: MarkRecord) =>
  m.from === m.to ? `${m.from}` : `${m.from}–${m.to}`;

function Row({ m, where }: { m: MarkRecord; where: string }) {
  return (
    <>
      <span
        aria-hidden
        className="mt-1 size-3 shrink-0 rounded-full border border-ink/15"
        style={{
          background: m.tone ? `var(--mark-${m.tone})` : "transparent",
        }}
      />
      <span className="min-w-0">
        <span className="type-ui-body text-ink">
          {where}
          <span className="sr-only">
            {m.tone ? `, highlighted ${TONE_NAMES[m.tone].toLowerCase()}` : ""}
          </span>
        </span>
        {m.note ? (
          <span className="mt-0.5 line-clamp-3 flex gap-1.5 type-ui-caption text-ink-muted">
            <NotebookPen aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {m.note}
          </span>
        ) : (
          <span className="block type-ui-caption text-ink-faint">
            {m.tone ? "Highlighted" : "Saved"}
          </span>
        )}
      </span>
    </>
  );
}
