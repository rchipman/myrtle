/**
 * The Bible's own awards (awards-look; Rob, 2026-12-28): the Old Testament,
 * the New Testament and the whole Bible, five tiers each, worked out from
 * saved progress and never stored.
 *
 * A testament's Explorer is every chapter of its books read; Explorer plus,
 * every book reflected on as well; its Scholar tiers come from its test. Each
 * tier stands on its own: a test passed doesn't stand in for the reflections.
 * The whole Bible has a tier once both testaments do.
 */
import { BOOKS, bookSlug, type Testament } from "@/lib/bible/books";
import { SECTIONS, type BibleSection } from "@/lib/bible/sections";
import { TIERS, type Tier } from "@/lib/tiers";
import type { AwardFacts, BibleBookProgress } from "./rules";
import { TESTAMENT_NAME } from "./testament-test";

/** The five tiers, lowest first. */
export const BIBLE_TIERS = ["explorer", "plus", ...TIERS] as const;
export type BibleTier = (typeof BIBLE_TIERS)[number];

export type BibleAwardId = "whole" | Testament;

export type BibleAward = {
  id: BibleAwardId;
  name: string;
  books: number;
  chapters: number;
  earned: ReadonlySet<BibleTier>;
  /** The highest tier earned, and the lowest still to earn. */
  highest: BibleTier | null;
  next: BibleTier | null;
};

/** Each testament's test, by the best tier it stands at (testament-tests). */
export type TestamentTests = Partial<Record<Testament, Tier | null>>;

/** What the awards read of a book. */
type BookRead = Pick<
  BibleBookProgress,
  "id" | "chaptersRead" | "chaptersTotal" | "reflected"
>;

const NAMES: Record<BibleAwardId, string> = {
  whole: "The whole Bible",
  ...TESTAMENT_NAME,
};

function award(
  id: BibleAwardId,
  infos: readonly { chapters: number }[],
  has: (tier: BibleTier) => boolean,
): BibleAward {
  const earned = new Set(BIBLE_TIERS.filter(has));
  return {
    id,
    name: NAMES[id],
    books: infos.length,
    chapters: infos.reduce((n, b) => n + b.chapters, 0),
    earned,
    highest: BIBLE_TIERS.findLast((t) => earned.has(t)) ?? null,
    next: BIBLE_TIERS.find((t) => !earned.has(t)) ?? null,
  };
}

function testamentAward(
  id: Testament,
  read: ReadonlyMap<string, BookRead>,
  test: Tier | null,
): BibleAward {
  const infos = BOOKS.filter((b) => b.testament === id);
  const books = infos.map((b) => read.get(bookSlug(b)));
  const explorer = books.every((b) => b && b.chaptersRead >= b.chaptersTotal);
  const plus = explorer && books.every((b) => b?.reflected);
  const reached = test ? TIERS.indexOf(test) : -1;
  return award(id, infos, (t) =>
    t === "explorer"
      ? explorer
      : t === "plus"
        ? plus
        : explorer && TIERS.indexOf(t) <= reached,
  );
}

/** The three awards, in the order the page shows them: the hardest first
 * (awards-hardest-first; Rob, 2026-12-29). */
export function bibleAwards(
  books: readonly BookRead[],
  tests: TestamentTests = {},
): BibleAward[] {
  const read = new Map(books.map((b) => [b.id, b]));
  const ot = testamentAward("OT", read, tests.OT ?? null);
  const nt = testamentAward("NT", read, tests.NT ?? null);
  return [
    award("whole", BOOKS, (t) => ot.earned.has(t) && nt.earned.has(t)),
    ot,
    nt,
  ];
}

/** The awards as a journey summary has them, each testament's test included. */
export const journeyBibleAwards = (j: {
  bible: readonly BookRead[];
  facts: Pick<AwardFacts, "testamentTests">;
}) =>
  bibleAwards(j.bible, {
    OT: j.facts.testamentTests?.OT.tier,
    NT: j.facts.testamentTests?.NT.tier,
  });

/** A section of the Bible as an award: one stamp for its last chapter read,
 * no tiers and no test (awards-section-stamps; Rob, 2026-12-28). */
export type SectionAward = Pick<BibleSection, "id" | "name" | "testament"> & {
  chapters: number;
  read: number;
  earned: boolean;
};

/** The nine section stamps, in Bible order. */
export function sectionAwards(books: readonly BookRead[]): SectionAward[] {
  const read = new Map(books.map((b) => [b.id, b.chaptersRead]));
  return SECTIONS.map(({ id, name, testament, books: infos, chapters }) => {
    const done = infos.reduce(
      (n, b) => n + Math.min(read.get(bookSlug(b)) ?? 0, b.chapters),
      0,
    );
    return {
      id,
      name,
      testament,
      chapters,
      read: done,
      earned: done === chapters,
    };
  });
}

/** How many tiers there are to earn, and how many of them are. The panel's
 * own count, with the arcs and the sections, is `biblePanel`. */
export const BIBLE_AWARDS_TOTAL = 3 * BIBLE_TIERS.length;
export const bibleAwardsEarned = (awards: readonly BibleAward[]) =>
  awards.reduce((n, a) => n + a.earned.size, 0);
