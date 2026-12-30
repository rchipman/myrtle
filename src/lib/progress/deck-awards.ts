/**
 * How far a deck has climbed (deck-awards; Rob, 2026-12-28), worked out from
 * the cards held and the latest answers, so nothing is saved.
 *
 * A book's deck stands at "stamp" once every card is collected, then bronze,
 * silver and gold at 80, 90 and 100% of its cards' questions answered right.
 * Explorer or Scholar makes no difference. A testament's decks stand at the
 * lowest level among them, and all 66 at the lower of the two testaments.
 */
import { BOOKS, bookSlug, type Testament } from "@/lib/bible/books";
import { TIERS } from "@/lib/tiers";
import { tierFor } from "./chapters";
import type { DeckSet, SetDeck } from "./deck-sets";
import type { ProgressState } from "./model";
import {
  allCards,
  latestAnswers,
  questionKey,
  type Catalog,
  type CollectedCard,
} from "./rules";
import { TESTAMENT_NAME } from "./testament-test";

/** The four levels, lowest first; "stamp" is every card collected. */
export const DECK_LEVELS = ["stamp", ...TIERS] as const;
export type DeckLevel = (typeof DECK_LEVELS)[number];
/** Each finished deck's level by book (or era); an unfinished deck isn't in it. */
export type DeckLevels = ReadonlyMap<string, DeckLevel>;

export function deckLevels(
  state: Pick<ProgressState, "answers">,
  catalog: Catalog,
  held: readonly Pick<CollectedCard, "idea">[],
): DeckLevels {
  const have = new Set(held.map((c) => c.idea));
  const latest = latestAnswers(state.answers);
  const decks = new Map<string, ReturnType<typeof allCards>>();
  for (const c of allCards(catalog))
    // a card with no questions can't be collected (collectedCards)
    if (c.questions.length)
      decks.set(c.book, [...(decks.get(c.book) ?? []), c]);
  const levels = new Map<string, DeckLevel>();
  for (const [book, cards] of decks) {
    if (!cards.every((c) => have.has(c.idea))) continue;
    const keys = cards.flatMap((c) =>
      c.questions.map((q) => questionKey(c.quiz, q)),
    );
    const share =
      keys.filter((k) => latest.get(k)?.correct).length / keys.length;
    levels.set(book, tierFor(share, share) ?? "stamp");
  }
  return levels;
}

export type DeckAward = {
  id: Testament | "whole";
  name: string;
  decks: number;
  cards: number;
  /** Where all its decks stand; null until every one is complete. */
  level: DeckLevel | null;
  /** The next level, and how many decks have reached it already. */
  next: { level: DeckLevel; there: number } | null;
  /** The decks its fan shows, the front one first. */
  fan: string[];
};

const rank = (l: DeckLevel | null | undefined) =>
  l ? DECK_LEVELS.indexOf(l) : -1;
export const reached = (a: Pick<DeckAward, "level">, l: DeckLevel) =>
  rank(a.level) >= rank(l);

function award(
  id: DeckAward["id"],
  books: readonly string[],
  sets: readonly DeckSet[],
  levels: DeckLevels,
  fan: string[],
): DeckAward {
  const lowest = Math.min(...books.map((b) => rank(levels.get(b))));
  const next = DECK_LEVELS[lowest + 1];
  return {
    id,
    name: id === "whole" ? "The whole Bible" : TESTAMENT_NAME[id],
    decks: books.length,
    cards: sets.reduce((n, s) => n + s.cards, 0),
    level: DECK_LEVELS[lowest] ?? null,
    next: next
      ? {
          level: next,
          there: books.filter((b) => rank(levels.get(b)) >= rank(next)).length,
        }
      : null,
    fan,
  };
}

/** A fan's five: the first deck of each of these sets, then their second ones. */
const fronts = (sets: readonly DeckSet[]) =>
  [0, 1]
    .flatMap((n) => sets.flatMap((s) => s.decks[n] ?? []))
    .slice(0, 5)
    .map((d): SetDeck["book"] => d.book);

/** All 66 decks, the Old Testament's, then the New Testament's: the hardest
 * first, as the Bible's awards run (awards-hardest-first). */
export function deckAwards(
  sets: readonly DeckSet[],
  levels: DeckLevels,
): DeckAward[] {
  const one = (t: Testament) => {
    const mine = sets.filter((s) => s.testament === t);
    const books = BOOKS.filter((b) => b.testament === t).map(bookSlug);
    return award(t, books, mine, levels, fronts(mine));
  };
  const nt = one("NT");
  const ot = one("OT");
  return [
    award("whole", BOOKS.map(bookSlug), sets, levels, [
      ot.fan[0],
      nt.fan[0],
      ot.fan[1],
      nt.fan[1],
      ot.fan[2],
    ]),
    ot,
    nt,
  ];
}

export const deckAwardsEarned = (awards: readonly DeckAward[]) =>
  awards.reduce((n, a) => n + rank(a.level) + 1, 0);
