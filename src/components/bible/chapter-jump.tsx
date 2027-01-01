"use client";
/**
 * "Chapters", beside the chapter's title (Rob, 2026-12-07: "a way to jump to
 * a chapter in the book"): the book's chapters as squares, filled in as the
 * reader gets through them (ChapterGrid), this one marked, each a link. The
 * book's name at the top opens the other books ("a way to jump to a
 * different book as well"): choosing one shows its chapters.
 *
 * ChapterSheet is the pill and its sheet, shared with a book page's
 * BookJump, so both switch books the same way (design review, 2026-12-15:
 * "makes it an affordance they will get used to quickly").
 */
import { useTranslation } from "@/components/myrtle/translation-switch";
import { applyTranslation } from "@/lib/translation";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { BOOKS, BOOK_BY_OSIS } from "@/lib/bible/books";
import { byTestament } from "@/lib/bible/sections";
import { cn } from "@/lib/cn";
import { ChapterGrid } from "./chapter-grid";
import { Segmented } from "@/components/myrtle/segmented";
import { PANEL_FLOATING } from "@/lib/ui";
import {
  JUMP_PILL,
  JUMP_SHEET,
  useEdgeAware,
} from "@/components/myrtle/edge-aware";

export function ChapterJump({
  osis,
  chapter,
  name,
  scope = "",
}: {
  osis: string;
  chapter: number;
  /** The book's name, for the button's label. */
  name: string;
  /** Sets its sheet's id apart where two show on one page (/tfl/design-system's themes). */
  scope?: string;
}) {
  const bible = useTranslation();
  return (
    <>
      {/* BSB or KJV, left of Chapters in the same pill (Rob, 2026-12-08) */}
      <Segmented
        label="Bible text"
        value={bible}
        onChange={applyTranslation}
        className="ml-auto shrink-0 translate-y-0.75 flex-nowrap"
        optionClassName="h-6.5 px-2.5 type-ui-label"
        options={[
          { value: "BSB", label: "BSB", title: "Berean Standard Bible" },
          { value: "KJV", label: "KJV", title: "King James Version" },
        ]}
      />
      <ChapterSheet
        osis={osis}
        chapter={chapter}
        name={name}
        // a page left stays mounted, hidden: its sheet needs its own name
        id={`chapters-${osis.toLowerCase()}-${chapter}${scope}`}
        className="translate-y-0.75"
      />
    </>
  );
}

/** The Chapters pill and its sheet: this book's chapters, or every book. */
export function ChapterSheet({
  osis,
  chapter,
  name,
  id,
  className,
}: {
  osis: string;
  /** The chapter being read, marked in the grid. */
  chapter?: number;
  name: string;
  /** The sheet's id, unique on the page. */
  id: string;
  className?: string;
}) {
  const pop = useRef<HTMLDivElement>(null);
  const bookName = useRef<HTMLButtonElement>(null);
  // the book shown, and whether the list of books is open in its place
  const [shown, setShown] = useState(osis);
  const [books, setBooks] = useState(false);
  const book = BOOK_BY_OSIS.get(shown)!;
  useEdgeAware([id]);
  // the list opens with the marked book in the middle, focused so the keyboard
  // carries on from there; the chapters open at their top
  useLayoutEffect(() => {
    const el = pop.current;
    if (!el) return;
    el.scrollTop = 0;
    const row = books && el.querySelector<HTMLElement>("[data-shown]");
    if (!row) return;
    const [r, box] = [row.getBoundingClientRect(), el.getBoundingClientRect()];
    el.scrollTop = (r.top + r.bottom) / 2 - (box.top + box.bottom) / 2;
    row.focus({ preventScroll: true });
  }, [books]);
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={`Chapters of ${name}`}
        className={cn(JUMP_PILL, className)}
      >
        Chapters
        <ChevronDown aria-hidden className="size-3.5" />
      </button>
      <div
        ref={pop}
        id={id}
        popover="auto"
        // opened again: back to this book
        onToggle={(e) => {
          if (e.newState !== "open") return;
          setShown(osis);
          setBooks(false);
        }}
        className={cn(
          PANEL_FLOATING,
          JUMP_SHEET,
          "w-[min(22rem,calc(100vw-2rem))] scroll-pt-14 scroll-pb-10 p-4",
        )}
      >
        {/* stays put over the list, so the way back is always in sight */}
        <div
          className={cn(
            "-mx-4 -mt-4 px-4 pt-4 pb-3",
            books && "sticky -top-4 z-10 bg-surface-raised",
          )}
        >
          <button
            ref={bookName}
            type="button"
            onClick={() => setBooks((b) => !b)}
            aria-expanded={books}
            className="-mx-2 inline-flex items-center gap-1 rounded-md px-2 py-1 type-headline-s text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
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
        </div>
        {books ? (
          <BookList
            here={osis}
            shown={shown}
            onPick={(b) => {
              setShown(b);
              setBooks(false);
              // the button picked is going: focus stays in the sheet
              bookName.current?.focus({ preventScroll: true });
            }}
          />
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

/** Every book, under the nine sections, in the two testaments (book-picker-nine-sections). */
export function BookList({
  here,
  shown,
  onPick,
}: {
  /** The book of the page it is on. */
  here: string;
  /** The book whose chapters the sheet shows, marked. */
  shown: string;
  onPick: (osis: string) => void;
}) {
  const testaments = byTestament(BOOKS, (b) => b.osis).map((t) => (
    <section key={t.id} className="not-first:mt-8">
      <h3 className="mb-2 type-headline-s text-ink">{t.label}</h3>
      {t.sections.map((s) => (
        <section key={s.id} className="mb-3">
          <h4 className="mb-1 type-ui-heading text-ink">{s.label}</h4>
          <ul className="flex flex-wrap gap-1">
            {s.books.map((b) => (
              <li key={b.osis}>
                <button
                  type="button"
                  onClick={() => onPick(b.osis)}
                  aria-current={b.osis === here ? "true" : undefined}
                  data-shown={b.osis === shown || undefined}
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
      ))}
    </section>
  ));
  return (
    <>
      {testaments}
      {/* the list goes on below: it fades into the sheet's foot, and at its
          end the fade lies on the space under the last book */}
      <div
        aria-hidden
        className="pointer-events-none sticky -bottom-4 -mx-4 -mt-3 -mb-4 h-10 bg-linear-to-t from-surface-raised to-transparent"
      />
    </>
  );
}
