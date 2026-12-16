/**
 * "Elsewhere in the world": the world events an era or book page shows on
 * its map (Rob, 2026-12-12). Server only.
 */
import { atlasWorldEvents } from "@/lib/atlas";
import { swapPart } from "@/components/myrtle/art-swap";
import { glossaryKey } from "@/lib/glossary";
import { isVisible } from "@/lib/content/load";
import { sheetTypeOf } from "@/lib/one-sheet";
import { formatYears } from "@/lib/world-events";
import { eventSheetHref, eventSheetIds } from "@/lib/content/event-sheet";
import type { AtlasWorldEvent } from "@/components/atlas/types";
import {
  getContent,
  visibleArcs,
  visibleBooks,
} from "@/lib/content/site-content";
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

/** At most this many powers on one map; events fill the rest. */
const POWERS = 4;
/** At most this many events at one place (Rome had six in one era). */
const PER_PLACE = 2;
/** Events within this many degrees count as one place. */
const SAME_PLACE = 1.5;

export type ElsewhereEvent = AtlasWorldEvent & {
  /** A kingdom or empire of the time, not one event (its glossary sheet). */
  power?: true;
  /**
   * Its own sheet, once written ("Read more" on the card and the row):
   * a power's glossary sheet, or the event's (content/event-sheets).
   */
  href?: string;
  /** The power it belongs to, linked to that power's sheet. */
  partOf?: { id: string; name: string; href: string };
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
  // a few great powers of the time first, then events (Rob, 2026-12-12:
  // "fill the spots with prominent powers as well as events")
  const powers = spread(
    worldPowers().filter(
      (w) => w.to >= years[0] && w.from <= years[1] && !inBibleLands(w),
    ),
    POWERS,
    seed,
  );
  const near = withPowers(
    atlasWorldEvents().filter(
      (w) =>
        w.image &&
        w.to >= years[0] - 25 &&
        w.from <= years[1] + 25 &&
        !inBibleLands(w),
    ),
  );
  // the shown powers' own events first, so a card and its power go
  // together; then the rest, spread first so the cap keeps them best
  // spaced in time
  const shown = new Set(powers.map((p) => p.id.replace(/^power-/, "")));
  const own = near.filter((w) => w.partOf && shown.has(w.partOf.id));
  const order = [
    ...spread(own, Math.ceil((n - powers.length) / 2), seed),
    ...spread(near, n, seed),
    ...near,
  ];
  const picked: ElsewhereEvent[] = [...powers];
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

/** A power's own events, oldest first: its sheet's "Events in its time". */
export function powerEvents(powerId: string): ElsewhereEvent[] {
  const ids = new Set(
    (getContent().worldEvents?.list ?? []).flatMap((e) =>
      e.power === powerId ? [e.id] : [],
    ),
  );
  return withSheets(atlasWorldEvents().filter((w) => ids.has(w.id)));
}

/** Each event with a link to its own sheet, when one is written. */
function withSheets<T extends AtlasWorldEvent>(
  list: T[],
): (T & ElsewhereEvent)[] {
  const written = eventSheetIds();
  return list.map((w) =>
    written.has(w.id) ? { ...w, href: eventSheetHref(w.id) } : w,
  );
}

/** Each event with the power it belongs to, when it names one. */
function withPowers(list: AtlasWorldEvent[]): ElsewhereEvent[] {
  const of = new Map(
    (getContent().worldEvents?.list ?? []).flatMap((e) =>
      e.power ? [[e.id, e.power]] : [],
    ),
  );
  const powers = new Map(worldPowers().map((p) => [p.id, p]));
  return withSheets(list).map((w) => {
    const p = powers.get(`power-${of.get(w.id)}`);
    return p
      ? { ...w, partOf: { id: of.get(w.id)!, name: p.title, href: p.href! } }
      : w;
  });
}

/** `n` items spaced evenly through a list (all of it when it is short). */
function spread<T>(list: T[], n: number, seed: number): T[] {
  if (list.length <= n) return list;
  const step = list.length / n;
  return Array.from(
    { length: n },
    (_, i) => list[Math.floor(i * step + (seed % step))],
  );
}

let powersCache: ElsewhereEvent[] | undefined;
/**
 * Kingdoms and empires with a glossary sheet, the years they lasted, a
 * point on the map and a picture (the sheet's first figure).
 */
function worldPowers(): ElsewhereEvent[] {
  // kept for the process in a build; in dev, read fresh so new sheets show
  if (powersCache && process.env.NODE_ENV === "production") return powersCache;
  powersCache = getContent()
    .entities.filter((e) => isVisible(e) && sheetTypeOf(e) === "power")
    .flatMap((e) => {
      if (e.kind !== "place" || !e.years || !e.location) return [];
      const fig = Object.values(e.sheet?.figures ?? {})[0];
      if (!fig) return [];
      const { from, to } = e.years;
      return [
        {
          id: `power-${e.id}`,
          power: true as const,
          title: e.name,
          // a kingdom or empire: the crown, as its mark-glyph is
          type: "ruler" as const,
          text: e.summary,
          image: {
            src: fig.src,
            alt: fig.alt,
            title: fig.title,
            credit: fig.credit,
            sourceUrl: fig.sourceUrl,
            focus: fig.focus,
            ...swapPart(fig),
          },
          region: "",
          realms: [],
          place: e.name,
          lat: e.location.lat,
          lon: e.location.lon,
          approximate: e.location.confidence !== "certain",
          from,
          to,
          when: formatYears(from, to, true),
          sources: [],
          href: `/glossary/${glossaryKey(e.kind, e.id)}`,
        },
      ];
    })
    .sort((a, b) => a.from - b.from);
  return powersCache;
}

/**
 * A book's events: from the span of the eras its stories are set in, its
 * place on the shelf as the seed so two books in one era differ.
 */
export function elsewhereForBook(bookId: string): ElsewhereEvent[] {
  const books = visibleBooks();
  const at = books.findIndex((b) => b.id === bookId);
  const book = books[at];
  // a book set in an era with no dates (Genesis, at creation) has no map
  if (!book || !ERA_YEARS[book.storyPlace as EraId]) return [];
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
