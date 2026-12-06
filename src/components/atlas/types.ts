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
