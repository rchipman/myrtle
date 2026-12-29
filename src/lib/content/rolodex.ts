import "server-only";
import { bookArt } from "@/lib/book-art";
import { BOOKS } from "@/lib/bible/books";
import { bySection } from "@/lib/bible/sections";
import { eraDoorIds, eraSpan } from "@/lib/content/era-door";
import { visibleBooks } from "@/lib/content/site-content";
import { ERAS, type EraId } from "@/lib/story";
import type { RoloItem } from "@/components/myrtle/rolodex";

/**
 * Each era borrows the painting of one of its books (Rob, 2026-12-11: the
 * era sketches are blurry; reuse a book's picture rather than draw new
 * ones). Genesis is a landscape with no one in it, so the Patriarchs take
 * Job, whose story is traditionally set in their time.
 */
export const ERA_BOOK: Record<
  EraId,
  { book: string; focus?: [number, number] }
> = {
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

/** Every book on the shelf, in order, for the book page's line. */
export function rolodexBooks(): RoloItem[] {
  return bySection(visibleBooks(), (b) => b.osis).flatMap((section) =>
    section.books.map((b) => {
      const img = bookArt(b.id, "hero")?.image;
      return {
        id: b.id,
        label: b.title,
        href: `/read/${b.id}`,
        group: section.label,
        src: img?.src,
        focus: img?.focus as [number, number] | undefined,
      };
    }),
  );
}

/** Every era, in order, for the era door's line. */
export function rolodexEras(): RoloItem[] {
  const shelf = visibleBooks();
  const doors = eraDoorIds();
  return ERAS.map((e) => {
    const pick = ERA_BOOK[e.id];
    const img = bookArt(pick.book, "hero")?.image;
    return {
      id: e.id,
      label: e.label,
      href: doors.includes(e.id) ? `/eras/${e.id}` : `/atlas?era=${e.id}`,
      src: img?.src,
      focus: pick.focus ?? (img?.focus as [number, number] | undefined),
      from: shelf.find((b) => b.id === pick.book)?.title,
      books: bookRange(shelf.filter((b) => b.storyPlace === e.id)),
      // "~" for "about" (Rob, 2026-12-12)
      years: eraSpan(e.id)?.replace(/^About /, "~"),
    };
  });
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
 * every book but like book start - book end (# books)", on one line, in the
 * short names Bibles use), in Bible order: "Exod to Deut · 4 books". A lone
 * book keeps its full name.
 */
function bookRange(list: { title: string }[]): string | undefined {
  if (list.length === 0) return undefined;
  if (list.length === 1) return list[0].title;
  return `${abbr(list[0].title)} to ${abbr(list.at(-1)!.title)} · ${list.length} books`;
}
