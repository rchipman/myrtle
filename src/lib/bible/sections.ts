/**
 * The nine sections of the Bible (awards-section-stamps; Rob, 2026-12-28:
 * "yes 9 seems like a good number for the divisions"). The one list of them:
 * anything that groups the 66 books by section reads it here.
 */
import { BOOKS, bookIndex, type BookInfo, type Testament } from "./books";

export type SectionId =
  | "law"
  | "kings"
  | "chronicles-esther"
  | "wisdom"
  | "major-prophets"
  | "minor-prophets"
  | "gospels-acts"
  | "pauls-letters"
  | "other-letters";

export type BibleSection = {
  id: SectionId;
  name: string;
  testament: Testament;
  books: readonly BookInfo[];
  chapters: number;
};

/** Each section by its first book: it runs to the book before the next one's. */
const STARTS: readonly [id: SectionId, name: string, first: string][] = [
  ["law", "Law", "Gen"],
  ["kings", "Into the Land and the Kings", "Josh"],
  ["chronicles-esther", "Chronicles to Esther", "1Chr"],
  ["wisdom", "Wisdom", "Job"],
  ["major-prophets", "Major Prophets", "Isa"],
  ["minor-prophets", "Minor Prophets", "Hos"],
  ["gospels-acts", "Gospels and Acts", "Matt"],
  ["pauls-letters", "Paul’s Letters", "Rom"],
  ["other-letters", "Other Letters and Revelation", "Heb"],
];

/** The nine, in Bible order. */
export const SECTIONS: readonly BibleSection[] = STARTS.map(
  ([id, name, first], i) => {
    const next = STARTS[i + 1];
    const books = BOOKS.slice(
      bookIndex(first),
      next ? bookIndex(next[2]) : undefined,
    );
    return {
      id,
      name,
      testament: books[0].testament,
      books,
      chapters: books.reduce((n, b) => n + b.chapters, 0),
    };
  },
);
