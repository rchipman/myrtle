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

const SECTION_OF = new Map(
  SECTIONS.flatMap((s) => s.books.map((b) => [b.osis, s.id] as const)),
);

/** The section one of the 66 books belongs to; none for anything else. */
export const sectionOf = (osis: string): SectionId | undefined =>
  SECTION_OF.get(osis);

/**
 * Any list of books under the nine sections, in Bible order, a section with
 * none of them left out (nine-sections-everywhere): the one way a list of
 * books is grouped. Within a section the list keeps its own order.
 */
export function bySection<T>(
  list: readonly T[],
  osisOf: (item: T) => string | undefined,
): { id: SectionId; label: string; books: T[] }[] {
  const groups = SECTIONS.map(({ id, name }) => ({
    id,
    label: name,
    books: list.filter((item) => {
      const osis = osisOf(item);
      return osis !== undefined && sectionOf(osis) === id;
    }),
  }));
  return groups.filter((g) => g.books.length > 0);
}

const TESTAMENTS: readonly [Testament, string][] = [
  ["OT", "Old Testament"],
  ["NT", "New Testament"],
];

/**
 * The same sections under the two testaments, for a list long enough to want
 * the larger groups (book-picker-nine-sections; Rob, 2026-12-31: "i would
 * still break them up by new and old testament as larger groups"). A
 * testament with none of the list's books is left out.
 */
export function byTestament<T>(
  list: readonly T[],
  osisOf: (item: T) => string | undefined,
) {
  const sections = bySection(list, osisOf);
  return TESTAMENTS.map(([id, label]) => ({
    id,
    label,
    sections: sections.filter(
      (s) => SECTIONS.find((x) => x.id === s.id)?.testament === id,
    ),
  })).filter((t) => t.sections.length > 0);
}
