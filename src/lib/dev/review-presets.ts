/**
 * The review presets, from content/dev/review-states.json (the studio hub
 * reads the same file for review-open-with-state). Add one there whenever a
 * review needs a state that isn't in it; lib/dev/review-state.ts says what
 * a preset can set.
 */
import presets from "../../../content/dev/review-states.json";
import type { ReviewPreset } from "./review-state";

export const REVIEW_PRESETS = presets as ReviewPreset[];

export const reviewPreset = (name: string) =>
  REVIEW_PRESETS.find((p) => p.name === name);

/** The link that opens `path` in the state of these presets, applied in order. */
export const reviewStateHref = (names: string[], path = "/") =>
  `/tfl/state?preset=${names.map(encodeURIComponent).join(",")}&to=${encodeURIComponent(path)}`;

/** A site path to land on, never another host. */
export const safeTarget = (to: string | undefined) =>
  to && /^\/(?!\/)[^\s\\]*$/.test(to) ? to : "/";

/** The path ids the presets walk, for the route to hand their steps over. */
export function presetPathIds(list: ReviewPreset[]): string[] {
  const ids = new Set<string>();
  for (const p of list)
    for (const id of [
      ...Object.keys(p.recipe?.paths ?? {}),
      ...Object.keys(p.recipe?.pathTest ?? {}),
    ])
      ids.add(id);
  return [...ids];
}
