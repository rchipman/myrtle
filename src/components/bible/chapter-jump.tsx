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
import { useRef, useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { BOOKS, BOOK_BY_OSIS } from "@/lib/bible/books";
import { cn } from "@/lib/cn";
import { ChapterGrid } from "./chapter-grid";
import { Segmented } from "@/components/myrtle/segmented";
import { PANEL_FLOATING } from "@/lib/ui";
import {
  JUMP_PILL,
  JUMP_SHEET,
  useEdgeAware,
} from "@/components/myrtle/edge-aware";

const TESTAMENTS = [
  { id: "OT", title: "Old Testament" },
  { id: "NT", title: "New Testament" },
] as const;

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
  // the book shown, and whether the list of books is open in its place
  const [shown, setShown] = useState(osis);
  const [books, setBooks] = useState(false);
  const book = BOOK_BY_OSIS.get(shown)!;
  useEdgeAware([id]);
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
          "w-[min(22rem,calc(100vw-2rem))] p-4",
        )}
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
