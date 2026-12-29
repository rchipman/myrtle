/**
 * The Atlas's data: every visible place, with where it is (when that is
 * known), how sure the identification is, and the ideas that tag it, each
 * with its era on the story ribbon (the Atlas's timeline). Server
 * only; the page hands it to the map.
 */
import { ideaHref } from "@/lib/idea-href";
import "server-only";
import { glossaryKey } from "./glossary";
import { hasSheet, hoverFacts } from "./content/one-sheet-view";
import { sheetTypeOf } from "./one-sheet";
import landscapes from "../../data/atlas/landscapes.json";

/** The land around a place and what stands there (data/atlas/landscapes.json). */
export function land(id: string): {
  land?: Landscape;
  settlement?: Settlement;
} {
  const e = (
    landscapes.places as Record<
      string,
      { land: Landscape } & Partial<Settlement>
    >
  )[id];
  if (!e) return {};
  return {
    land: e.land,
    settlement: e.size && { size: e.size, region: e.region },
  };
}

/** The place sketches there are to show (the stand-in medallions,
 * placeholder-place-*), by kind: the Atlas stands them in its paper scene. */
export function atlasSketches(): Record<string, string> {
  return Object.fromEntries(
    PLACEHOLDER_KINDS.filter((k) => k.startsWith("place-")).flatMap((k) => {
      const id = standIn(k);
      return id ? [[k, id]] : [];
    }),
  );
}
import { swapPart } from "@/components/myrtle/art-swap";
import { getPortrait } from "@/lib/art";
import { isVisible } from "@/lib/content/load";
import type { Place } from "@/lib/content/schema";
import {
  getContent,
  visibleBooks,
  visibleIdeas,
} from "@/lib/content/site-content";
import type {
  AtlasDetails,
  AtlasJourney,
  AtlasMoment,
  AtlasPlace,
  AtlasPlaceLite,
  AtlasPower,
  AtlasWorldEvent,
  AtlasWorldEventLite,
  Landscape,
  Settlement,
} from "@/components/atlas/types";
import { standIn } from "@/lib/art";
import { nameLinks, nameVerseCount } from "@/lib/bible/names";
import { once } from "@/lib/content/site-content";

/**
 * A pin's size on the Atlas: how many verses name the place, with each key
 * idea it appears in counting as four more, so Bethlehem and Golgotha rank
 * with the busy cities (docs/plans/atlas-pins.md). Three steps, not a scale:
 * 3 at 70 and over (46 of 276 places), 2 at 15 and over (80), else 1 (150).
 */
export const PIN_STEPS = { large: 70, medium: 15 } as const;
export function pinSize(verses: number, ideas: number): 1 | 2 | 3 {
  const score = verses + 4 * ideas;
  return score >= PIN_STEPS.large ? 3 : score >= PIN_STEPS.medium ? 2 : 1;
}
import { PLACEHOLDER_KINDS } from "@/lib/content/schema";
import { formatYears } from "@/lib/world-events";
import { visiblePath } from "@/lib/content/paths";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import type { EraId } from "@/lib/story";

export function atlasPlaces(): AtlasPlace[] {
  const ideas = visibleBooks().flatMap((b) =>
    visibleIdeas(b.id).map((i) => ({ book: b, idea: i })),
  );
  return getContent()
    .entities.filter(isVisible)
    .flatMap((e) => (e.kind === "place" ? [e as Place] : []))
    .map((p) => ({
      // the one sheet's short lines, as the hover cards show them, so the
      // panel and the glossary say the same thing (Rob, 2026-12-09)
      ...((f) => (f.length > 0 ? { facts: f } : {}))(hoverFacts(p)),
      sheet: {
        href: `/glossary/${glossaryKey("place", p.id)}`,
        full: hasSheet(p),
      },
      id: p.id,
      kind: "place" as const,
      ...land(p.id),
      name: p.name,
      summary: p.summary,
      say: p.say,
      original: p.original,
      portrait: getPortrait(p.portrait) ? p.portrait : undefined,
      at: p.location && {
        lat: p.location.lat,
        lon: p.location.lon,
        confidence: p.location.confidence,
      },
      appears: ideas
        .filter(({ idea }) => idea.tags.places.includes(p.id))
        .map(({ book, idea }) => ({
          href: ideaHref(book.id, idea.id),
          title: idea.title,
          book: book.title,
          // the arc's era where it has one (Genesis), else the book's
          era: (book.arcs.find((a) => a.id === idea.arc)?.era ??
            book.storyPlace) as EraId,
        })),
    }))
    .map((p) => ({
      ...p,
      eras: p.appears.map((a) => a.era),
      size: pinSize(nameVerseCount(nameLinks()[p.id] ?? ""), p.appears.length),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

/**
 * Each written place's pin size, by its id, as the Atlas draws it, so the
 * era, book and place maps size a place the same way (Rob, 2026-12-14:
 * "lets do pins next").
 */
export function placeSizes(): ReadonlyMap<string, 1 | 2 | 3> {
  return once(
    "place-sizes",
    () => new Map(atlasPlaces().map((p) => [p.id, p.size] as const)),
  );
}

/** The places as the Atlas page first sends them: no card-only fields. */
export function atlasPlacesLite(): AtlasPlaceLite[] {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- left for /atlas/details
  return atlasPlaces().map(({ appears, say, original, ...lite }) => lite);
}

/** The world events as the Atlas page first sends them. */
export function atlasWorldEventsLite(): AtlasWorldEventLite[] {
  return atlasWorldEvents().map(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- left for /atlas/details
    ({ detail, image, sources, ...lite }) => lite,
  );
}

/** What the Atlas's cards add, by id, served once as /atlas/details. */
export function atlasDetails(): AtlasDetails {
  return {
    places: Object.fromEntries(
      atlasPlaces().map((p) => [
        p.id,
        {
          appears: p.appears,
          ...(p.say !== undefined && { say: p.say }),
          ...(p.original !== undefined && { original: p.original }),
        },
      ]),
    ),
    events: Object.fromEntries(
      atlasWorldEvents().map((e) => [
        e.id,
        {
          sources: e.sources,
          ...(e.detail !== undefined && { detail: e.detail }),
          ...(e.image !== undefined && { image: e.image }),
        },
      ]),
    ),
  };
}

/**
 * The journeys whose stops are all visible places with a location (a journey
 * with a hole in it is left out rather than drawn wrong).
 */
export function atlasJourneys(): AtlasJourney[] {
  const content = getContent();
  const entity = (kind: string, id: string) =>
    content.entities.find(
      (e) => e.kind === kind && e.id === id && isVisible(e),
    );
  return content.journeys.filter(isVisible).flatMap((j) => {
    const stops = j.stops.map((st) => {
      const p = entity("place", st.place) as Place | undefined;
      return p?.location
        ? {
            place: p.id,
            name: p.name,
            lat: p.location.lat,
            lon: p.location.lon,
            ref: st.ref,
            refLabel: isValidRef(st.ref) ? formatRef(st.ref) : st.ref,
            note: st.note,
          }
        : null;
    });
    if (stops.some((s) => !s)) return [];
    return [
      {
        id: j.id,
        title: j.title,
        summary: j.summary,
        era: j.era as EraId,
        people: j.people.map((id) => entity("person", id)?.name ?? id),
        stops: stops as AtlasJourney["stops"],
      },
    ];
  });
}

/**
 * The moments on each era's own timeline: The Whole Story's sessions in
 * story order, each with the mapped places its ideas name. A session whose
 * places no one can locate (Eden) stays on the line with none.
 */
export function atlasMoments(): AtlasMoment[] {
  const mapped = new Set(atlasPlaces().flatMap((p) => (p.at ? [p.id] : [])));
  return (visiblePath()?.sessions ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    era: s.era as EraId,
    recap: s.recap,
    href: `/path/${s.id}`,
    places: [...new Set(s.ideaViews.flatMap((k) => k.tags.places))].filter(
      (id) => mapped.has(id),
    ),
  }));
}

/** The world events, each pinned where it happened, oldest first. */
export function atlasWorldEvents(): AtlasWorldEvent[] {
  const content = getContent();
  return (content.worldEvents?.list ?? [])
    .filter(isVisible)
    .sort((a, b) => a.year.from - b.year.from)
    .map((e) => ({
      id: e.id,
      title: e.title,
      type: e.type,
      ...(e.bible && { bible: e.bible }),
      text: e.claim.text,
      ...(e.detail && { detail: e.detail }),
      ...(e.image && {
        image: {
          src: e.image.src,
          alt: e.image.alt,
          title: e.image.title,
          credit: e.image.credit,
          sourceUrl: e.image.sourceUrl,
          focus: e.image.focus,
          ...(e.hero?.from === e.image.sourceUrl &&
            e.hero.checked &&
            !e.image.swap && {
              large: { src: e.hero.src, focus: e.hero.focus },
            }),
          ...swapPart(e.image),
        },
      }),
      region: e.region,
      // a grouping tagged on purpose ("(Holy Roman Empire)") shows bare
      realms: (e.realms ?? []).map((r) => r.replace(/^\((.*)\)$/, "$1")),
      place: e.location.place,
      lat: e.location.lat,
      lon: e.location.lon,
      approximate: e.location.confidence === "approximate",
      from: e.year.from,
      to: e.year.to,
      when: formatYears(e.year.from, e.year.to, e.about),
      sources: e.claim.sources.flatMap((id) => {
        const s = content.sources.find((x) => x.id === id);
        return s ? [{ title: s.title, url: s.url }] : [];
      }),
    }));
}

/** The powers' cards, by their Cliopatria name. */
export function atlasPowers(): Record<string, AtlasPower> {
  const content = getContent();
  const out: Record<string, AtlasPower> = {};
  for (const p of (content.powers?.list ?? []).filter(isVisible)) {
    const claims = [
      p.lasted,
      p.ruler,
      p.places,
      ...p.events,
      p.fall,
      p.story,
    ].filter((c) => !!c);
    const ids = [...new Set(claims.flatMap((c) => c.sources))];
    out[p.name] = {
      name: p.name,
      when: formatYears(p.years.from, p.years.to, true),
      lasted: p.lasted.text,
      ...(p.ruler && { ruler: p.ruler.text }),
      ...(p.places && { places: p.places.text }),
      events: p.events.map((c) => c.text),
      ...(p.fall && { fall: p.fall.text }),
      ...(p.story && { story: p.story.text }),
      sources: ids.flatMap((id) => {
        const s = content.sources.find((x) => x.id === id);
        return s ? [{ title: s.title, url: s.url }] : [];
      }),
    };
  }
  // A power with a glossary sheet of type power: its card is the sheet's
  // summary and short lines, so the facts are written once (Rob, 2026-12-09).
  // A hand-written card above wins while both exist.
  for (const e of content.entities.filter(
    (x) => isVisible(x) && sheetTypeOf(x) === "power",
  )) {
    const names = [
      e.name,
      ...Object.keys(BORDER_SHEET).filter((n) => BORDER_SHEET[n] === e.id),
    ];
    const facts = hoverFacts(e);
    for (const name of names)
      out[name] ??= {
        name,
        when: "",
        lasted: e.summary,
        events: [],
        sources: [],
        ...(facts.length > 0 && { facts }),
        sheet: `/glossary/${glossaryKey(e.kind, e.id)}`,
      };
  }
  return out;
}

/** Border names (Cliopatria) that differ from their glossary entry's name. */
const BORDER_SHEET: Record<string, string> = {
  "Neo-Assyrian Empire": "assyria",
};
