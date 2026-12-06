import type { EntityView } from "@/components/myrtle/entity-chip";
import type { LocationConfidence } from "@/lib/content/schema";
import type { EraId } from "@/lib/story";

export type AtlasPlace = EntityView & {
  kind: "place";
  /** Absent when no one knows where it was (Eden). */
  at?: { lat: number; lon: number; confidence: LocationConfidence };
  appears: { href: string; title: string; book: string; era: EraId }[];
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
