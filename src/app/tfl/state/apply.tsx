"use client";

import { useEffect } from "react";
import {
  REVIEW_CHANGE_EVENT,
  applyPresets,
  type ReviewPreset,
} from "@/lib/dev/review-state";
import { useJourneyData } from "@/lib/progress/hooks";
import type { PathInfo } from "@/lib/progress/path";

/**
 * Applies the presets in this browser once the journey data is in, then
 * goes on to the page under review. A full load, so the boot scripts
 * (theme, translation, nudity) read the new settings.
 */
export function ApplyReviewState({
  presets,
  paths,
  to,
}: {
  presets: ReviewPreset[];
  paths: PathInfo[];
  to: string;
}) {
  const data = useJourneyData();
  useEffect(() => {
    if (!data) return;
    // A preset naming a book or path that isn't there throws, and the dev
    // overlay says which (the integration test checks every preset first).
    applyPresets(
      localStorage,
      presets,
      {
        catalog: data.catalog,
        paths,
        stations: data.stations,
        awards: data.awards,
      },
      Date.now(),
    );
    window.dispatchEvent(new Event(REVIEW_CHANGE_EVENT));
    location.replace(to);
  }, [data, presets, paths, to]);
  return (
    <p className="font-ui text-ink-muted" role="status">
      Opening {to} as {presets.map((p) => p.name).join(", ")}…
    </p>
  );
}
