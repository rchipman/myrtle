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

export type CardSpec =
  | { kind: "body"; index: number }
  | {
      kind: "quote";
      index: number;
      /** Further quotes read straight after it, on the same card. */
      also?: number[];
    }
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
