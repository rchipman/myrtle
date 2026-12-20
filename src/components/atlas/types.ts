import type { EventType } from "@/lib/event-types";
import type { EntityView } from "@/components/myrtle/entity-chip";
import type { SwapFields } from "@/components/myrtle/art-swap";
import type { LocationConfidence } from "@/lib/content/schema";
import type { EraId } from "@/lib/story";

/** The land around a place (data/atlas/landscapes.json): the paper
 * scene at the foot of the map while a chapter is read aloud. */
export type Landscape =
  | "sea"
  | "coast"
  | "river"
  | "spring"
  | "plain"
  | "hills"
  | "mountain"
  | "wilderness";
/** What stands there, by size, and where it is not the Levant, whose look. */
export type Settlement = {
  size: "camp" | "small" | "medium" | "large";
  region?: "egyptian" | "mesopotamian" | "greco-roman";
};

export type AtlasPlace = EntityView & {
  kind: "place";
  land?: Landscape;
  settlement?: Settlement;
  /** Absent when no one knows where it was (Eden). */
  at?: { lat: number; lon: number; confidence: LocationConfidence };
  appears: { href: string; title: string; book: string; era: EraId }[];
  /** The era of each idea it appears in, one per idea (so `eras.length` is
   * the number of ideas): enough for the map to filter and rank places
   * before the full `appears` list has loaded. */
  eras: EraId[];
  /** Its pin's size, 1 to 3, by how often Scripture names it (pinSize). */
  size: 1 | 2 | 3;
  /** Its glossary page; `full` when the one sheet has more than the summary. */
  sheet: { href: string; full: boolean };
};

export const CONFIDENCE_LABEL: Record<LocationConfidence, string> = {
  certain: "Location certain",
  likely: "Location likely",
  uncertain: "Location uncertain",
  unknown: "Location unknown",
};

/** A journey: places in the order Scripture gives them (content/journeys). */
export type AtlasJourney = {
  id: string;
  title: string;
  summary: string;
  era: EraId;
  /** Who travels, by name. */
  people: string[];
  stops: {
    place: string;
    name: string;
    lat: number;
    lon: number;
    ref: string;
    /** The reference written out (Genesis 11:31). */
    refLabel: string;
    note: string;
  }[];
};

/**
 * A moment on an era's own timeline: a session of The Whole Story, in story
 * order, with the places its ideas name.
 */
export type AtlasMoment = {
  id: string;
  title: string;
  era: EraId;
  recap: string;
  /** The session, to read it. */
  href: string;
  /** Its places on the map, in the order its ideas name them. */
  places: string[];
};

/** Something happening elsewhere in the world (content/world-events.json). */
export type AtlasWorldEvent = {
  id: string;
  title: string;
  /** What kind of event: its icon on every surface. */
  type: EventType;
  /** Where the Bible names it: its mark is a circle, not a diamond. */
  bible?: string;
  text: string;
  detail?: string;
  /** Its picture, for the hover card. */
  image?: {
    src: string;
    alt: string;
    /** What it shows, as a museum label would say. */
    title: string;
    credit: string;
    sourceUrl: string;
    /** Where crops should centre (x, y as fractions). */
    focus?: [number, number];
    /**
     * The same picture up to 1600px wide (public/art/world/large) with its
     * checked focus, for the side card's wide frame; never on a swapped one.
     */
    large?: { src: string; focus: [number, number] };
    /** An artwork with nudity, and the picture shown when the reader hides it. */
    nudity?: true;
    swap?: SwapFields;
  };
  region: string;
  /** The powers it names, by Cliopatria name (their cards: AtlasPower). */
  realms: string[];
  place: string;
  lat: number;
  lon: number;
  approximate: boolean;
  /** Signed years, BC negative, for matching an era. */
  from: number;
  to: number;
  /** Ready to show: "About 2560 BC". */
  when: string;
  sources: { title: string; url: string }[];
};

/*
 * The Atlas page sends the map only what it draws and labels up front. What
 * only an open card shows (a place's ideas and names, an event's picture,
 * detail and sources) comes after, in one cached file (/atlas/details), so
 * a phone has far less to download and parse before the map starts
 * (speed pass, 2026-12-11: the page carried about 730 KB of card data).
 */

/** What a place's card adds to what the map needs. */
export type AtlasPlaceMore = Pick<AtlasPlace, "appears" | "say" | "original">;
/** What an event's card adds to what the map needs. */
export type AtlasWorldEventMore = Pick<
  AtlasWorldEvent,
  "detail" | "image" | "sources"
>;
/** A place as the page first sends it. */
export type AtlasPlaceLite = Omit<AtlasPlace, keyof AtlasPlaceMore>;
/** A world event as the page first sends it. */
export type AtlasWorldEventLite = Omit<
  AtlasWorldEvent,
  keyof AtlasWorldEventMore
>;
/** The cards' extra data, by id (/atlas/details). */
export type AtlasDetails = {
  places: Record<string, AtlasPlaceMore>;
  events: Record<string, AtlasWorldEventMore>;
};

/**
 * A power on the borders (content/powers.json): its card, opened from an
 * era's map or a world event. Every line is a sourced claim's text.
 */
export type AtlasPower = {
  name: string;
  /** Ready to show: "About 1650 to 1180 BC". */
  when: string;
  lasted: string;
  ruler?: string;
  places?: string;
  events: string[];
  fall?: string;
  story?: string;
  /** Every source its lines cite, once each. */
  sources: { title: string; url: string }[];
  /** From its glossary sheet: the short lines, and the sheet's page. */
  facts?: { label: string; text: string }[];
  sheet?: string;
};

/** A book in the Atlas's "Follow a book" chooser. */
export type AtlasBookRef = {
  id: string;
  name: string;
  chapters: number;
  /** Its key events on the map so far (content/books/<id>/map.json). */
  events: number;
  /** Myrtle has the book's own pages (a deck, a book card). */
  ours: boolean;
};

/** A place a book names, located by the index of names. */
export type AtlasBookPlace = {
  /** The index of names' id. */
  id: string;
  name: string;
  lat: number;
  lon: number;
  confidence: LocationConfidence;
  brief?: string;
  /** Our own place (content/places), where we wrote one. */
  ours?: string;
  /** The verses that name it, by chapter. */
  verses: Record<number, number[]>;
  /** Its pin's size, 1 to 3, as on the Atlas (pinSize). */
  size: 1 | 2 | 3;
};

/** A key event in a book, pinned where it happened. */
export type AtlasBookEvent = {
  id: string;
  title: string;
  kind:
    | "battle"
    | "crossing"
    | "covenant"
    | "miracle"
    | "meeting"
    | "birth"
    | "death"
    | "journey"
    | "other";
  text: string;
  ref: string;
  /** The reference written out (Exodus 14:21–31). */
  refLabel: string;
  chapter: number;
  /** The index of names' place, where it has one. */
  place?: string;
  /** Where the pin goes, by name. */
  name: string;
  lat: number;
  lon: number;
  confidence: LocationConfidence;
};

/** One book to follow on the Atlas (/atlas/book/<id>). */
export type AtlasBook = {
  id: string;
  osis: string;
  name: string;
  chapters: number;
  /** Each chapter's first heading in the BSB, "" where it has none. */
  heads: string[];
  places: AtlasBookPlace[];
  events: AtlasBookEvent[];
};
