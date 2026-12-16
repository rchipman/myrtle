"use client";
/**
 * The book being read, small beside My Journey in the Bible reader's top
 * controls, as the deck and the passport sit on steps (book-progress-button,
 * Rob 2026-12-15: "small book icon with donut progress that can be opened at
 * anytime"). A tap lifts open the same book My Journey's shelf and the
 * book's celebration open (OpeningBook), its chapters each marked read, quiz
 * and reflected. The gilt donut counts those marks across the book.
 */
import { useJourney, useJourneyData } from "@/lib/progress/hooks";
import type { ChapterLine } from "./book-open";
import { DonutBadge } from "./deck-button";
import { JourneyBook, journeyBook } from "./journey-book";

/** The little book's width in the top controls, as the little deck's. */
const W = 22;

/**
 * Marks a book's chapters can hold, and how many are made: read and
 * reflected for each chapter, and its quiz taken (every question answered)
 * where the chapter has one. A chapter with no quiz counts two.
 */
export function bookMarks(chapters: ChapterLine[]) {
  let got = 0;
  let of = 0;
  for (const c of chapters) {
    of += c.quiz?.length ? 3 : 2;
    if (c.read) got++;
    if (c.reflected) got++;
    if (c.quiz?.length && c.quiz.every((q) => q !== null)) got++;
  }
  return { got, of };
}

export function BookButton({ book }: { book: string }) {
  const data = useJourneyData();
  const j = useJourney(data);
  // the same room while progress loads, so the bar does not shift
  if (!j || !data) return <span aria-hidden className="size-11 shrink-0" />;
  const b = journeyBook(j, data, book);
  if (!b) return null;
  const { got, of } = bookMarks(b.pages.chapters);
  return (
    // the whole 44px round opens the book, not only the little cover: a tap
    // beside it passes to the cover's own button, which keeps the focus
    <span
      data-book-button
      onClick={(e) => {
        // (the open book is portalled: its clicks bubble here through React)
        const at = e.target as Node;
        const cover = e.currentTarget.querySelector("button");
        if (!cover || !e.currentTarget.contains(at) || cover.contains(at))
          return;
        cover.click();
      }}
      className="relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-colors hover:bg-ink/5"
    >
      <JourneyBook j={j} data={data} book={book} width={W} openOnHash="book" />
      <DonutBadge got={got} of={of} />
    </span>
  );
}
