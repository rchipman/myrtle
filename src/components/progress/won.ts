/**
 * What each collection has won, the one rule for every place that shows it
 * (Rob, 2026-12-12): the hub's row, the shelves and the celebrations.
 */
import type { Award } from "@/lib/content/schema";
import type { BookTestStanding } from "@/lib/progress/chapters";
import type { ProgressState } from "@/lib/progress/model";
import { readerMode } from "@/lib/progress/rules";
import type { BookWon } from "./journey-row";

/**
 * A book of the Bible: the stamp once its closing reflection is written; a
 * Scholar who has passed its test wears the seal of that tier instead.
 */
export function bookWon(
  state: ProgressState,
  earned: Array<Pick<Award, "rule">>,
  book: string,
  test?: Pick<BookTestStanding, "tier"> | null,
): BookWon | undefined {
  const stamped = earned.some(
    (a) => a.rule.type === "bible-book" && a.rule.book === book,
  );
  if (!stamped) return undefined;
  return readerMode(state) === "scholar" && test?.tier ? test.tier : "stamp";
}

/**
 * A deck: every card collected. A card is collected only with its questions
 * right, so a full deck is gold; the open diamond waits on Explorer cards,
 * which aren't built yet.
 */
export const deckWon = (has: number, all: number): BookWon | undefined =>
  all > 0 && has >= all ? "gold" : undefined;

/** A passport: every step stamped. The seal's tiers wait on a path test. */
export const passportWon = (finished: boolean): BookWon | undefined =>
  finished ? "stamp" : undefined;
