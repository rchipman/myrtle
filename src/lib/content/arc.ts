/**
 * The Bible's story arc for the Read page: each era of the grand story and
 * the books set in it, in story order. A book goes where its story is set,
 * not where it sits on the shelf, so Job sits with the patriarchs and the
 * Psalms with David's kingdom. Where scholars disagree about when a book is
 * set or was written, `debated` says so, and the page shows it.
 */
import { BOOKS, bookSlug, type BookInfo } from "@/lib/bible/books";
import { ERAS, ERA_YEARS, type EraId } from "@/lib/story";

const ARC: Partial<Record<EraId, string>> = {
  creation: "genesis",
  patriarchs: "job",
  exodus: "exodus leviticus numbers deuteronomy",
  "conquest-judges": "joshua judges ruth",
  kingdom:
    "1-samuel 2-samuel 1-kings 1-chronicles psalms proverbs ecclesiastes song-of-songs",
  "divided-kingdom":
    "2-kings 2-chronicles isaiah hosea joel amos jonah micah nahum habakkuk zephaniah jeremiah",
  exile: "lamentations ezekiel daniel obadiah",
  return: "ezra nehemiah esther haggai zechariah malachi",
  jesus: "matthew mark luke john",
  "early-church":
    "acts romans 1-corinthians 2-corinthians galatians ephesians philippians colossians 1-thessalonians 2-thessalonians 1-timothy 2-timothy titus philemon hebrews james 1-peter 2-peter 1-john 2-john 3-john jude revelation",
};

/** Books whose setting or date is argued over: placed by the usual view. */
export const DEBATED = new Set(["job", "joel", "obadiah", "daniel"]);

export type ArcEra = {
  id: EraId;
  label: string;
  /** "about 1500 to 1200 BC", or null for Creation. */
  when: string | null;
  books: BookInfo[];
};

const bySlug = new Map(BOOKS.map((b) => [bookSlug(b), b]));

const year = (y: number) => (y < 0 ? `${-y} BC` : `AD ${y}`);

function span(id: EraId): string | null {
  const y = ERA_YEARS[id];
  if (!y) return null;
  const [from, to] = y;
  const range =
    from < 0 && to < 0
      ? `${-from} to ${-to} BC`
      : from < 0
        ? `${year(from)} to ${year(to)}`
        : `AD ${from} to ${to}`;
  // Before the kings the dates are traditional (story.ts): say so.
  return from < -1050 ? `about ${range}` : range;
}

export function storyArc(): ArcEra[] {
  return ERAS.flatMap((e) => {
    const slugs = ARC[e.id];
    if (!slugs) return [];
    const books = slugs.split(" ").map((s) => {
      const b = bySlug.get(s);
      if (!b) throw new Error(`arc.ts: no book "${s}"`);
      return b;
    });
    return [{ id: e.id, label: e.label, when: span(e.id), books }];
  });
}
