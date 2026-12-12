/**
 * "Elsewhere in the world": the world events an era or book page shows on
 * its map (Rob, 2026-12-12). Server only.
 */
import { atlasWorldEvents } from "@/lib/atlas";
import type { AtlasWorldEvent } from "@/components/atlas/types";
import { visibleArcs, visibleBooks } from "@/lib/content/site-content";
import { ERA_YEARS, type EraId } from "@/lib/story";

/**
 * The Bible's own lands, left out: Egypt's delta to the Persian Gulf, the
 * Mediterranean coast to Mesopotamia. What happens there is the Bible's
 * story or beside it, not "elsewhere".
 */
const BIBLE_LANDS = { west: 29, east: 50, south: 24, north: 38 };
const inBibleLands = (e: { lat: number; lon: number }) =>
  e.lon >= BIBLE_LANDS.west &&
  e.lon <= BIBLE_LANDS.east &&
  e.lat >= BIBLE_LANDS.south &&
  e.lat <= BIBLE_LANDS.north;

/** At most this many events at one place (Rome had six in one era). */
const PER_PLACE = 2;
/** Events within this many degrees count as one place. */
const SAME_PLACE = 1.5;

export type ElsewhereEvent = AtlasWorldEvent & {
  /**
   * Its own sheet, once written ("Read more" on the card and the row). None
   * yet: the event one sheets are an MVP row on /status.
   */
  href?: string;
};

/**
 * Up to `n` pictured events from the years given (25 either side), outside
 * the Bible's lands, at most two to a place, spread evenly across the span.
 * `seed` shifts which ones a long list gives, so two books in one era differ.
 */
export function elsewhere(
  years: readonly [number, number] | null | undefined,
  { n = 12, seed = 0 }: { n?: number; seed?: number } = {},
): ElsewhereEvent[] {
  if (!years) return [];
  const near = atlasWorldEvents().filter(
    (w) =>
      w.image &&
      w.to >= years[0] - 25 &&
      w.from <= years[1] + 25 &&
      !inBibleLands(w),
  );
  // spread first, so the cap keeps the events best spaced in time
  const step = near.length / n;
  const order =
    near.length <= n
      ? near
      : [
          ...Array.from(
            { length: n },
            (_, i) => near[Math.floor(i * step + (seed % step))],
          ),
          ...near,
        ];
  const picked: ElsewhereEvent[] = [];
  for (const w of order) {
    if (picked.length >= n) break;
    if (picked.some((p) => p.id === w.id)) continue;
    const there = picked.filter(
      (p) => Math.hypot(p.lat - w.lat, p.lon - w.lon) < SAME_PLACE,
    ).length;
    if (there < PER_PLACE) picked.push(w);
  }
  return picked.sort((a, b) => a.from - b.from);
}

/**
 * A book's events: from the span of the eras its stories are set in, its
 * place on the shelf as the seed so two books in one era differ.
 */
export function elsewhereForBook(bookId: string): ElsewhereEvent[] {
  const books = visibleBooks();
  const at = books.findIndex((b) => b.id === bookId);
  const book = books[at];
  if (!book) return [];
  const spans = [
    ...new Set(
      visibleArcs(book.id).map(
        ({ arc }) => (arc.era ?? book.storyPlace) as EraId,
      ),
    ),
  ].flatMap((e) => (ERA_YEARS[e] ? [ERA_YEARS[e]] : []));
  if (!spans.length) return [];
  return elsewhere(
    [Math.min(...spans.map((y) => y[0])), Math.max(...spans.map((y) => y[1]))],
    { seed: at },
  );
}

/** Every event some era or book page shows: the ones that need a sheet. */
export function elsewhereShown(): ElsewhereEvent[] {
  const all = [
    ...(Object.keys(ERA_YEARS) as EraId[]).flatMap((e) =>
      elsewhere(ERA_YEARS[e]),
    ),
    ...visibleBooks().flatMap((b) => elsewhereForBook(b.id)),
  ];
  return [...new Map(all.map((e) => [e.id, e])).values()];
}
