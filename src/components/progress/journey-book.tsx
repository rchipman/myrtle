"use client";
/**
 * A book of the Bible as the reader's own: its leather cover, which lifts and
 * opens onto every chapter (read, quiz, reflected), with a link to read on.
 * One component for My Journey's shelf and the reader's book button
 * (book-progress-button, Rob 2026-12-16: "reuse that").
 */
import Link from "@/components/myrtle/link";
import { BookAward } from "@/components/myrtle/book-stamp";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import type { JourneyData, useJourney } from "@/lib/progress/hooks";
import { readerMode } from "@/lib/progress/rules";
import { OpeningBook } from "./book-open";
import { bookPages } from "./book-pages";
import { bookWon } from "./won";

export type Journey = NonNullable<ReturnType<typeof useJourney>>;

const INFO = new Map(BOOKS.map((b) => [bookSlug(b), b]));

/** A book's open-book pages and standing, as the shelf and the button show it. */
export function journeyBook(j: Journey, data: JourneyData, book: string) {
  const info = INFO.get(book);
  const progress = j.bible.find((b) => b.id === book);
  if (!info || !progress) return null;
  const read = j.facts.chapters.get(book);
  const pages = bookPages(j.progress, data, book, read);
  if (!pages) return null;
  const next =
    Array.from({ length: info.chapters }, (_, i) => i + 1).find(
      (c) => !read?.has(c),
    ) ?? 1;
  const earned =
    !!pages.award && j.earned.some((a) => a.id === pages.award!.id);
  return { info, progress, pages, next, earned };
}

export function JourneyBook({
  j,
  data,
  book,
  width,
  tilt = 0,
  openOnHash,
}: {
  j: Journey;
  data: JourneyData;
  book: string;
  width: number;
  tilt?: number;
  /** Opens itself when the address ends with this hash (#book). */
  openOnHash?: string;
}) {
  const b = journeyBook(j, data, book);
  if (!b) return null;
  const { info, progress, pages, next, earned } = b;
  const test = j.facts.bookTests?.get(book);
  const scholar = readerMode(j.progress) === "scholar";
  const begun = progress.chaptersRead > 0;
  return (
    <OpeningBook
      s={pages.cover}
      read={progress.chaptersRead}
      of={progress.chaptersTotal || 1}
      title={pages.award?.title}
      chapters={pages.chapters}
      parts={pages.parts}
      award={
        <BookAward
          book={info.name}
          earned={earned}
          tier={test?.tier}
          tested={scholar && !!test}
          size={90}
        />
      }
      won={bookWon(j.progress, j.earned, book, test)}
      reflected={progress.reflected}
      tilt={tilt}
      openOnHash={openOnHash}
      next={next}
      width={width}
      under={
        <Link
          href={bibleHref(info.osis, next)}
          prefetch="auto"
          className="rounded-full bg-[#f6eedd] px-4 py-1.5 font-ui text-sm text-[#2f2a20] shadow"
        >
          {progress.chaptersRead >= progress.chaptersTotal
            ? `Read ${info.name} again`
            : begun
              ? `Read on at chapter ${next}`
              : `Start ${info.name}`}
        </Link>
      }
    />
  );
}
