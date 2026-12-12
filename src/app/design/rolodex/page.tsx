import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookArt } from "@/lib/book-art";
import { GENRE_LABEL } from "@/lib/content/read";
import { visibleBooks } from "@/lib/content/site-content";
import { ERAS, type EraId } from "@/lib/story";
import { eraSpan } from "@/lib/content/era-door";
import { BOOKS } from "@/lib/bible/books";
import { RolodexMock, type RoloItem } from "./rolodex-mock";

export const metadata: Metadata = {
  title: "Rolodex · Design system",
  robots: { index: false },
};

/**
 * Each era borrows the painting of one of its books (Rob, 2026-12-11: the
 * era sketches are blurry; reuse a book's picture rather than draw new
 * ones). Genesis is a landscape with no one in it, so the Patriarchs take
 * Job, whose story is traditionally set in their time.
 */
const ERA_BOOK: Record<EraId, { book: string; focus?: [number, number] }> = {
  creation: { book: "genesis" },
  patriarchs: { book: "job", focus: [0.68, 0.45] },
  exodus: { book: "exodus" },
  "conquest-judges": { book: "joshua", focus: [0.5, 0.35] },
  kingdom: { book: "1-kings", focus: [0.42, 0.32] },
  "divided-kingdom": { book: "2-kings", focus: [0.68, 0.38] },
  exile: { book: "daniel" },
  return: { book: "nehemiah" },
  jesus: { book: "mark", focus: [0.7, 0.4] },
  "early-church": { book: "acts" },
  "after-the-bible": { book: "revelation" },
};

/**
 * Mock (Rob, 2026-12-11): on the book and era pages, turn through every
 * book or era in the spot the neighbour line sits today, and a picker for
 * the far jumps. Dev only; nothing here is wired in.
 */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  const shelf = visibleBooks();
  const books: RoloItem[] = shelf.map((b) => {
    const img = bookArt(b.id, "hero")?.image;
    return {
      id: b.id,
      label: b.title,
      group: GENRE_LABEL[b.genre],
      src: img?.src,
      focus: img?.focus as [number, number] | undefined,
    };
  });
  const eras: RoloItem[] = ERAS.map((e) => {
    const pick = ERA_BOOK[e.id];
    const img = bookArt(pick.book, "hero")?.image;
    return {
      id: e.id,
      label: e.label,
      src: img?.src,
      focus: pick.focus ?? (img?.focus as [number, number] | undefined),
      from: books.find((b) => b.id === pick.book)?.label,
      books: bookRange(shelf.filter((b) => b.storyPlace === e.id)),
      // "~" for "about" (Rob, 2026-12-12)
      years: eraSpan(e.id)?.replace(/^About /, "~"),
    };
  });
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="type-headline-l">
        One line for books and eras, and a picker
      </h1>
      <div className="mt-2 max-w-prose space-y-2 font-ui text-ink-muted">
        <p>
          The book and era pages share one line, in the spot and at the size the
          book line has today. Swipe, drag, scroll sideways or use the arrow
          keys to turn it. Two smaller medallions fade out past each neighbour,
          and each bit of line fades with the medallion it leads to.
        </p>
        <p>
          For the far jumps, tap the middle medallion: every book, by shelf, or
          every era, opens beneath it. Tapping a medallion at the side opens it
          straight away, as the links do today.
        </p>
        <p>
          The eras now borrow a painting from one of their books instead of the
          blurry sketches, so both lines match.
        </p>
      </div>
      <RolodexMock books={books} eras={eras} />
    </main>
  );
}

/**
 * A book's usual short name, as Bibles and study notes print it (SBL style:
 * Exod, Deut, 1 Sam, Zeph): its OSIS id with a space after the number.
 */
const abbr = (title: string) => {
  const b = BOOKS.find((x) => x.name === title);
  return b ? b.osis.replace(/^(\d)/, "$1 ") : title;
};

/**
 * The books an era covers, by the era each is set in (Rob, 2026-12-12: "not
 * every book but like book start - book end (# books)", then "needs to fit
 * on one line - can we use the three letter abbreviation? ... or whatever
 * the convention bibles use"), in Bible order: "Exod to Deut · 4 books". A lone book keeps its full name.
 */
function bookRange(list: { title: string }[]): string | undefined {
  if (list.length === 0) return undefined;
  if (list.length === 1) return list[0].title;
  return `${abbr(list[0].title)} to ${abbr(list.at(-1)!.title)} · ${list.length} books`;
}
