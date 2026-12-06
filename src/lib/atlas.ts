/**
 * The Atlas's data: every visible place, with where it is (when that is
 * known), how sure the identification is, and the ideas that tag it, each
 * with its era on the story ribbon (the Atlas's timeline). Server
 * only; the page hands it to the map.
 */
import "server-only";
import { getPortrait } from "@/lib/art";
import { isVisible } from "@/lib/content/load";
import type { Place } from "@/lib/content/schema";
import {
  getContent,
  visibleBooks,
  visibleIdeas,
} from "@/lib/content/site-content";
import type { AtlasJourney, AtlasPlace } from "@/components/atlas/types";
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
      id: p.id,
      kind: "place" as const,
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
          href: `/read/${book.id}/${idea.id}`,
          title: idea.title,
          book: book.title,
          // the arc's era where it has one (Genesis), else the book's
          era: (book.arcs.find((a) => a.id === idea.arc)?.era ??
            book.storyPlace) as EraId,
        })),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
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
