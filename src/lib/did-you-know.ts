/**
 * Choosing a "Did you know?" card for a page. Pure, so it is unit-tested.
 *
 * A card fits an idea when its passages overlap the idea's, or it shares
 * people, places, objects or themes with it. An overlapping passage counts 4;
 * each shared tag counts 1. A card needs at least 2 to be shown, so a single
 * shared name (Jesus, Paul) is not enough on its own.
 */
import { parseRef, verseKey } from "./bible/reference";
import type { DidYouKnow, KeyIdea, Tags } from "./content/schema";

export const PASSAGE_WEIGHT = 4;
export const MIN_SCORE = 2;

type Span = [number, number];

function spans(refs: string[]): Span[] {
  return refs.flatMap((r) => {
    const parsed = parseRef(r);
    return parsed
      ? parsed.ranges.map(
          (x) => [verseKey(x.start), verseKey(x.end)] satisfies Span,
        )
      : [];
  });
}

/** True when any verse is in both lists of references. */
export function passagesOverlap(a: string[], b: string[]): boolean {
  const bs = spans(b);
  return spans(a).some(([s1, e1]) =>
    bs.some(([s2, e2]) => s1 <= e2 && s2 <= e1),
  );
}

type TagLists = Pick<Tags, "people" | "places" | "objects" | "themes">;

function sharedTags(a: TagLists, b: TagLists): number {
  let n = 0;
  for (const key of ["people", "places", "objects", "themes"] as const) {
    const set = new Set(a[key]);
    n += b[key].filter((id) => set.has(id)).length;
  }
  return n;
}

export type FactCandidate = Pick<DidYouKnow, "id" | "claim" | "tags">;
export type IdeaContext = Pick<KeyIdea, "whereToRead" | "tags">;

/** How well a card fits an idea (0 = not at all). */
export function factScore(fact: FactCandidate, idea: IdeaContext): number {
  const overlap = passagesOverlap(
    [...fact.tags.passages, ...fact.claim.refs],
    [...idea.tags.passages, ...idea.whereToRead],
  );
  return (overlap ? PASSAGE_WEIGHT : 0) + sharedTags(fact.tags, idea.tags);
}

/**
 * Cards that fit an idea, best first (ties by id, so the choice is stable).
 * The page shows only the first one the reader has not dismissed.
 */
export function factsForIdea<F extends FactCandidate>(
  facts: F[],
  idea: IdeaContext,
  limit = 3,
): F[] {
  return facts
    .map((f) => ({ f, score: factScore(f, idea) }))
    .filter((x) => x.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || a.f.id.localeCompare(b.f.id))
    .slice(0, limit)
    .map((x) => x.f);
}
