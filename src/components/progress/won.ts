/**
 * What each collection has won, the one rule for every place that shows it
 * (Rob, 2026-12-12): the hub's row, the shelves and the celebrations.
 */
import type { Award } from "@/lib/content/schema";
import type { BookmarkTier, BookTestStanding } from "@/lib/progress/chapters";
import type { ProgressState } from "@/lib/progress/model";
import { readerMode } from "@/lib/progress/rules";
import type { BookWon } from "./journey-row";

/**
 * A book of the Bible: the stamp once every chapter is read (reflecting is
 * optional, and adds Explorer plus's small diamond on the cover); a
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
 * A deck: every card collected (Rob, 2026-12-12). Every card answered makes
 * it gold; even one Explorer card in it, taken without its questions, leaves
 * the open diamond until those are answered.
 */
export const deckWon = (
  has: number,
  all: number,
  explorer = 0,
): BookWon | undefined =>
  all > 0 && has >= all ? (explorer > 0 ? "stamp" : "gold") : undefined;

/**
 * A passport: the stamp once every step is stamped; a Scholar who has passed
 * the path test wears the seal of that tier instead (pathTestStanding gives a
 * tier to Scholars only).
 */
export const passportWon = (
  finished: boolean,
  tier?: BookmarkTier | null,
): BookWon | undefined => (finished ? (tier ?? "stamp") : undefined);
