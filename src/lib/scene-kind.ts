/**
 * Which painted scene a place calls for, shared by the Atlas (the scene at the
 * foot of the map) and the chapter page (the scene at the foot of the
 * reading): a settlement by its size, in its region's look (a Levant town
 * turned Greco-Roman from the time of Jesus), else its open ground; the sea
 * while a sea sound plays.
 */
import type { Landscape, Settlement } from "@/components/atlas/types";
import type { EraId } from "@/lib/story";

/** The sounds of the sea, and the sea each paints: while one plays, the
 * scene is that sea (data/audio/beds.json clips). */
const SEA_SCENE: Record<string, string> = {
  waves: "place-water",
  storm: "sea-storm",
  underwater: "sea-deep",
};
export const SEA_SOUNDS = new Set(Object.keys(SEA_SCENE));
/** The sea for a sound of the sea; the calm sea for any other. */
export const seaKind = (clip: string | null | undefined) =>
  SEA_SCENE[clip ?? ""] ?? "place-water";
export const LATE_ERAS = new Set<EraId>([
  "jesus",
  "early-church",
  "after-the-bible",
]);
/** The sketch for open ground, by its land. */
export const GROUND_SKETCH: Record<Landscape, string> = {
  sea: "water",
  coast: "water",
  river: "river",
  spring: "spring",
  plain: "plain",
  hills: "plain",
  mountain: "mountain",
  wilderness: "desert",
};

/** A place's kind ("place-levant-medium", "place-water"): its sketch is
 * placeholder-{kind}, its wide scene public/art/atlas/band-{kind}.webp. */
export function sceneKind(
  place: { land?: Landscape; settlement?: Settlement } | null,
  era: EraId | null | undefined,
) {
  const s = place?.settlement;
  const late = era && LATE_ERAS.has(era);
  return s
    ? s.size === "camp"
      ? "place-camp"
      : `place-${s.region ?? (late ? "greco-roman" : "levant")}-${s.size}`
    : `place-${GROUND_SKETCH[place?.land ?? "hills"]}`;
}

/** The rooms and courts a stretch of verses can be inside
 * (data/atlas/interiors.json): a scene each, in place of the place. */
export const INTERIORS = [
  "interior-tent",
  "interior-house",
  "interior-upper-room",
  "interior-tabernacle",
  "interior-temple-solomon",
  "interior-temple-herod",
  "interior-synagogue",
  "interior-egyptian-court",
  "interior-palace",
  "interior-prison",
] as const;

/** The six days of Genesis 1, each painted once (Rob, 2026-12-08: "we
 * can generate genesis 1 scenes because they will be the front door for
 * most folks and set the stage"): set by the verse, as the rooms are. */
export const CREATION = [
  "creation-light",
  "creation-sky",
  "creation-land",
  "creation-lights",
  "creation-creatures",
  "creation-animals",
  "creation-people",
  "creation-hand",
] as const;
/** Great moments with a painting of their own (Rob, 2026-12-08: "do it"),
 * set by the verse in data/atlas/interiors.json, as the rooms are. */
export const STORIES = [
  "story-eden",
  "story-flood",
  "story-ark-rest",
  "story-babel",
  "story-moriah",
  "story-ladder",
  "story-well",
  "story-bush",
  "story-passover",
  "story-red-sea",
  "story-sinai",
  "story-jericho",
  "story-elah",
  "story-carmel",
  "story-furnace",
  "story-lions",
  "story-pasture",
  "story-bethlehem",
  "story-jordan",
  "story-galilee",
  "story-mount",
  "story-entry",
  "story-gethsemane",
  "story-golgotha",
  "story-tomb",
  "story-pentecost",
  "story-damascus",
  "story-shipwreck",
  "story-new-jerusalem",
] as const;
const ONCE = new Set<string>([...CREATION, ...STORIES]);

/** The kinds with a wide scene painted for the foot of the screen
 * (scripts/art/prompts.json, "atlas-band-*"): every kind of place, the
 * seas and the interiors (Rob, 2026-12-08: "do it"). */
export const SCENE_BANDS = new Set<string>([
  ...["camp", "water", "river", "spring", "plain", "mountain", "desert"].map(
    (k) => `place-${k}`,
  ),
  // no place is yet a small Egyptian town, so none is painted
  ...["levant", "greco-roman", "mesopotamian", "egyptian"]
    .flatMap((r) => ["small", "medium", "large"].map((z) => `place-${r}-${z}`))
    .filter((k) => k !== "place-egyptian-small"),
  "sea-storm",
  "sea-deep",
  ...INTERIORS,
  ...CREATION,
  ...STORIES,
]);

/** Each scene is painted three times, for variety (Rob: "or all 3 i
 * guess"): which of them, steady for the same seed (a chapter, a place),
 * so a chapter keeps its painting and the next may show another. */
export const BAND_VERSIONS = 3;
export function bandOf(kind: string, seed: string) {
  if (ONCE.has(kind)) return `${kind}-1`;
  let h = 0;
  for (const c of seed + kind) h = (h * 31 + c.charCodeAt(0)) | 0;
  return `${kind}-${1 + (Math.abs(h) % BAND_VERSIONS)}`;
}
