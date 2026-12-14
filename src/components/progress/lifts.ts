/**
 * Which big celebration is due next (award-lifts.tsx plays it). Kept apart
 * from the celebrations themselves so every page can check for one without
 * loading their code; celebration.tsx loads AwardLift only when one is due.
 */
import { fullArcs } from "@/components/passport/path-arcs";
import type { BookmarkTier } from "@/lib/progress/chapters";
import type { JourneyData, useJourney } from "@/lib/progress/hooks";
import { readerMode } from "@/lib/progress/rules";
import type { BookWon } from "./journey-row";
import { bookWon } from "./won";

export type Journey = NonNullable<ReturnType<typeof useJourney>>;

const TIERS: BookmarkTier[] = ["bronze", "silver", "gold"];
const sealKey = (book: string, tier: BookmarkTier) => `seal:${book}:${tier}`;
/** The seals up to this tier: winning gold at once is bronze and silver seen too. */
const sealKeys = (book: string, tier: BookmarkTier) =>
  TIERS.slice(0, TIERS.indexOf(tier) + 1).map((t) => sealKey(book, t));

export type Lift =
  | {
      kind: "book";
      keys: string[];
      book: string;
      from: BookWon | null;
      to: BookWon;
    }
  | { kind: "deck"; keys: string[]; book: string }
  | { kind: "passport"; keys: string[]; path: string };

/** The next big celebration due, if any; its keys are marked seen once it closes. */
export function nextLift(
  j: Journey,
  data: Pick<JourneyData, "catalog">,
  seen: Record<string, number>,
): Lift | null {
  const pending = j.earned.filter((a) => !(`award:${a.id}` in seen));
  const scholar = readerMode(j.progress) === "scholar";

  for (const a of pending) {
    // a book's stamp, or (a Scholar who took its test first) its seal at once
    if (a.rule.type === "bible-book") {
      const book = a.rule.book;
      const to = bookWon(
        j.progress,
        j.earned,
        book,
        j.facts.bookTests?.get(book),
      );
      if (!to) continue;
      return {
        kind: "book",
        book,
        from: null,
        to,
        keys: [`award:${a.id}`, ...(to === "stamp" ? [] : sealKeys(book, to))],
      };
    }
    // a path with no passport drawn yet keeps its toast
    if (a.rule.type === "path-complete" && fullArcs(a.rule.path))
      return { kind: "passport", path: a.rule.path, keys: [`award:${a.id}`] };
  }

  // a seal won or bettered on a book already stamped
  if (scholar)
    for (const [book, test] of j.facts.bookTests ?? []) {
      const to = test.tier;
      if (!to || sealKey(book, to) in seen) continue;
      const stamped = j.earned.find(
        (a) => a.rule.type === "bible-book" && a.rule.book === book,
      );
      if (!stamped || !(`award:${stamped.id}` in seen)) continue;
      const below = TIERS.slice(0, TIERS.indexOf(to)).filter(
        (t) => sealKey(book, t) in seen,
      );
      return {
        kind: "book",
        book,
        from: below.at(-1) ?? "stamp",
        to,
        keys: sealKeys(book, to),
      };
    }

  // a deck whose last card was just collected: gold when every card is
  // answered, the open diamond while any is an Explorer card ("deck:x:open"),
  // and gold again later once those are answered
  for (const b of data.catalog.books) {
    const all = b.cards?.length ?? 0;
    if (!all || `deck:${b.id}` in seen) continue;
    const mine = j.cards.filter((c) => c.book === b.id);
    if (mine.length < all) continue;
    const fresh = mine.filter((c) => !(`card:${c.idea}` in seen));
    const open = `deck:${b.id}:open`;
    const gold = !mine.some((c) => c.explorer);
    if (gold ? fresh.length > 0 || open in seen : !(open in seen))
      return {
        kind: "deck",
        book: b.id,
        keys: [
          ...(gold ? [`deck:${b.id}`] : []),
          open,
          ...fresh.map((c) => `card:${c.idea}`),
        ],
      };
  }
  return null;
}
