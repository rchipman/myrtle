/**
 * Idea cards: one key idea as a sequence of cards, one point per card, with no
 * rewrite of the content (Deepstash-style; see components/myrtle/idea-cards.tsx).
 *
 * Order:
 *   - one card per `body` paragraph, in order (the first keeps the drop cap);
 *   - each `quotes` entry as its own scripture card, placed by `quoteSlot`;
 *   - a last "Go further" card for the passage expander, "Go deeper" and
 *     "Evidence" (depth stays on demand inside that card, not as extra cards).
 *
 * Images (`assignCardImages`): content card n shows tile n of the idea's sprite
 * sheet; a card with no tile shows the first tagged person's or place's portrait
 * if that has not been shown yet; otherwise no image. No image appears twice.
 */

import { expandRef, verseKey } from "./bible/reference";

export type CardSpec =
  | {
      kind: "body";
      index: number;
      /** A narrated deck: the paragraph's own verse has a reading's card. */
      bare?: true;
    }
  | {
      kind: "quote";
      index: number;
      /** Further quotes read straight after it, on the same card. */
      also?: number[];
    }
  /** A narrated deck: the verses one reading reads aloud. */
  | { kind: "verse"; ref: string }
  | { kind: "further" };

/**
 * Quote placement: quote q (0-based) follows body paragraph q + 1, capped at the
 * last paragraph. So the first quote lands after the second paragraph, which in
 * our ideas is usually where the story reaches the verse being quoted, and the
 * paragraph after it can comment on it. Quotes past the end stack, in order,
 * after the last paragraph.
 */
export function quoteSlot(q: number, bodyCount: number): number {
  return Math.min(q + 1, Math.max(bodyCount - 1, 0));
}

export function buildCards(
  idea: { body: readonly unknown[]; quotes: readonly unknown[] },
  {
    further = true,
    paired = false,
  }: {
    further?: boolean;
    /** Each paragraph carries its own verse (`verses`): no quote cards. */
    paired?: boolean;
  } = {},
): CardSpec[] {
  const cards: CardSpec[] = [];
  for (let b = 0; b < idea.body.length; b++) {
    cards.push({ kind: "body", index: b });
    if (paired) continue;
    for (let q = 0; q < idea.quotes.length; q++)
      if (quoteSlot(q, idea.body.length) === b)
        cards.push({ kind: "quote", index: q });
  }
  if (further) cards.push({ kind: "further" });
  return cards;
}

/** Whether two refs share a verse (an unreadable ref shares none). */
function sharesVerse(a: string, b: string) {
  const keys = (r: string) => {
    try {
      return expandRef(r).map(verseKey);
    } catch {
      return [];
    }
  };
  const mine = new Set(keys(a));
  return keys(b).some((k) => mine.has(k));
}

/**
 * A narrated Path stop's deck (path-slides-follow-narration): the cards in
 * the order the narrator reads them, so following along only ever turns on.
 * The idea's paragraphs first, as its clip reads them through; then a verse
 * card for each reading the narrator leads into (`readings`, in the order
 * they are read). No paragraph shows its own verse (`verses`), read or not
 * (path-idea-card-verses, Rob: "get the idea deck read entirely and then
 * reinforce it with the verses"): the reading's cards carry Scripture. A
 * Bible quote a reading reads from gives way to that reading's card; one no
 * reading touches stays after the readings, as does another writer's words.
 * Silent readers get the same deck.
 */
export function readAlongCards(
  idea: {
    body: readonly unknown[];
    /** Each quote's ref, or null for another writer's words. */
    quotes: ReadonlyArray<string | null>;
    verses?: readonly string[];
  },
  readings: readonly string[],
  { further = true }: { further?: boolean } = {},
): CardSpec[] {
  const read = (ref: string) => readings.some((r) => sharesVerse(r, ref));
  // path-idea-card-verses: every paragraph is bare, read or not; the verse
  // slides carry Scripture
  const cards: CardSpec[] = idea.body.map((_, index) =>
    idea.verses?.[index]
      ? { kind: "body", index, bare: true }
      : { kind: "body", index },
  );
  for (const ref of readings) cards.push({ kind: "verse", ref });
  // a paired idea shows no quote cards (its verses stand in for them)
  if (!idea.verses?.length)
    idea.quotes.forEach((ref, index) => {
      if (ref === null || !read(ref)) cards.push({ kind: "quote", index });
    });
  if (further) cards.push({ kind: "further" });
  return cards;
}

export type CardImage = {
  src: string;
  alt: string;
  /** A sprite-sheet tile (cream canvas, brushed edge) or a portrait medallion crop. */
  kind: "tile" | "portrait";
  /** A portrait's whole painting with its brushed edge, shown on Parchment. */
  painted?: string;
};

/** The art an idea can draw on: its tiles in order, and one fallback portrait. */
export type IdeaArt = { tiles: CardImage[]; portrait?: CardImage };

/**
 * One image (or none) per card, by position. Only content cards (body and quote)
 * take images; the "Go further" card holds controls and stays plain.
 */
export function assignCardImages(
  cards: readonly CardSpec[],
  art: IdeaArt,
): Array<CardImage | undefined> {
  const used = new Set<string>();
  let n = 0;
  return cards.map((card) => {
    if (card.kind === "further") return undefined;
    const candidates = [art.tiles[n++], art.portrait];
    const pick = candidates.find((c) => c && !used.has(c.src));
    if (pick) used.add(pick.src);
    return pick;
  });
}

/**
 * Quote cards that fall one after another are read as one passage card
 * (Rob, 2026-12-08: "when multiple verses are stacked we should do something
 * different"). `joins(q)` says whether quote q may join: Bible quotes only, so
 * another writer's words never sit under the open book.
 */
export function joinQuotes(
  cards: CardSpec[],
  joins: (q: number) => boolean,
): CardSpec[] {
  const out: CardSpec[] = [];
  for (const c of cards) {
    const last = out.at(-1);
    if (
      c.kind === "quote" &&
      last?.kind === "quote" &&
      joins(c.index) &&
      joins(last.index)
    ) {
      out[out.length - 1] = { ...last, also: [...(last.also ?? []), c.index] };
    } else out.push(c);
  }
  return out;
}

/** Whether an idea has anything to go further with (its Go further shows). */
export const hasFurther = (idea: {
  whereToRead: readonly unknown[];
  deeper: readonly unknown[];
  claims: readonly unknown[];
}) =>
  idea.whereToRead.length > 0 ||
  idea.deeper.length > 0 ||
  idea.claims.length > 0;

/**
 * Whether a Path stop's Go further sends its passages to Read it in
 * Scripture (the Ruth pilot, read-it-in-scripture) in place of laying them
 * open: then the sheet shows only links to them, and the narrator, who
 * reads only what is shown, leaves them out (go-further-narrated).
 */
export const readsInScripture = (idea: { book: string }) =>
  idea.book === "ruth";
