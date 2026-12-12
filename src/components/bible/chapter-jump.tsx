"use client";
/**
 * "Chapters", beside the chapter's title (Rob, 2026-12-07: "a way to jump to
 * a chapter in the book"): the book's chapters as squares, filled in as the
 * reader gets through them (ChapterGrid), this one marked, each a link. The
 * book's name at the top opens the other books ("a way to jump to a
 * different book as well"): choosing one shows its chapters.
 */
import { useTranslation } from "@/components/myrtle/translation-switch";
import { applyTranslation } from "@/lib/translation";
import { useRef, useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { BOOKS, BOOK_BY_OSIS } from "@/lib/bible/books";
import { cn } from "@/lib/cn";
import { ChapterGrid } from "./chapter-grid";

const TESTAMENTS = [
  { id: "OT", title: "Old Testament" },
  { id: "NT", title: "New Testament" },
] as const;

export function ChapterJump({
  osis,
  chapter,
  name,
}: {
  osis: string;
  chapter: number;
  /** The book's name, for the button's label. */
  name: string;
}) {
  const pop = useRef<HTMLDivElement>(null);
  // the book shown, and whether the list of books is open in its place
  const [shown, setShown] = useState(osis);
  const [books, setBooks] = useState(false);
  const bible = useTranslation();
  const book = BOOK_BY_OSIS.get(shown)!;
  // a page left stays mounted, hidden: its sheet needs its own name
  const id = `chapters-${osis.toLowerCase()}-${chapter}`;
  const anchor = `--${id}`;
  return (
    <>
      {/* BSB or KJV, left of Chapters in the same pill (Rob, 2026-12-08) */}
      <div
        role="radiogroup"
        aria-label="Bible text"
        className="ml-auto inline-flex h-8 shrink-0 translate-y-0.75 items-center rounded-full border border-rule p-0.5"
      >
        {(["BSB", "KJV"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={bible === t}
            onClick={() => applyTranslation(t)}
            className={`inline-flex h-full items-center rounded-full px-2.5 type-ui-label transition-colors focus-visible:outline-2 focus-visible:outline-focus ${
              bible === t
                ? "bg-surface-sunken text-ink"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <button
        type="button"
        popoverTarget={id}
        aria-label={`Chapters of ${name}`}
        style={{ anchorName: anchor } as React.CSSProperties}
        className="inline-flex h-8 shrink-0 translate-y-0.75 items-center gap-1 rounded-full border border-rule px-3 type-ui-label text-ink-muted hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
      >
        Chapters
        <ChevronDown aria-hidden className="size-3.5" />
      </button>
      <div
        ref={pop}
        id={id}
        popover="auto"
        style={
          {
            positionAnchor: anchor,
            inset: "auto",
            top: "anchor(bottom)",
            right: "anchor(right)",
          } as React.CSSProperties
        }
        // opened again: back to this book
        onToggle={(e) => {
          if (e.newState !== "open") return;
          setShown(osis);
          setBooks(false);
        }}
        className="m-0 mt-1 max-h-[min(32rem,calc(100dvh-6rem))] w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-rule bg-surface-raised p-4 shadow-raised"
      >
        <button
          type="button"
          onClick={() => setBooks((b) => !b)}
          aria-expanded={books}
          className="-mx-2 mb-3 inline-flex items-center gap-1 rounded-md px-2 py-1 type-headline-s text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
        >
          {books ? (
            <>
              <ArrowLeft aria-hidden className="size-4" />
              {book.name}
            </>
          ) : (
            <>
              {book.name}
              <ChevronDown aria-hidden className="size-4 text-ink-muted" />
              <span className="sr-only">: choose another book</span>
            </>
          )}
        </button>
        {books ? (
          TESTAMENTS.map((t) => (
            <section key={t.id} className="mb-3">
              <h3 className="mb-1 type-ui-heading text-ink">{t.title}</h3>
              <ul className="flex flex-wrap gap-1">
                {BOOKS.filter((b) => b.testament === t.id).map((b) => (
                  <li key={b.osis}>
                    <button
                      type="button"
                      onClick={() => {
                        setShown(b.osis);
                        setBooks(false);
                      }}
                      aria-current={b.osis === osis ? "true" : undefined}
                      className={cn(
                        "rounded-sm px-1.5 py-0.5 font-ui text-sm hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus",
                        b.osis === shown
                          ? "bg-ink text-on-ink hover:bg-ink/85"
                          : "text-ink",
                      )}
                    >
                      {b.name}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))
        ) : (
          <ChapterGrid
            key={shown}
            osis={shown}
            current={shown === osis ? chapter : undefined}
            summary
            // the page left stays mounted: close the sheet as it goes
            onPick={() => pop.current?.hidePopover()}
          />
        )}
      </div>
    </>
  );
}
