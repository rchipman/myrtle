/**
 * Paths written but not yet narrated, for the narration tests: a new path is
 * built without paid voice (entity-path-babylon), and its narration is a plan
 * item of its own. The narration tests skip these ids and fail once one has a
 * narration file, so the list only shrinks. Any other path with no narration
 * still fails.
 */
export const UNVOICED_PATHS: string[] = [
  "babylon", // path-babylon-narration
  "jesus", // path-jesus-narration
  "paul", // path-paul-narration
  "the-cross", // path-the-cross-narration
  "david", // path-david-narration
  "ruth", // path-ruth-narration
  "the-temple", // path-the-temple-narration
  "mary", // path-mary-narration
  "egypt", // path-egypt-narration
  "the-tablets", // path-the-tablets-narration
  "moses", // path-moses-narration
  "the-bronze-serpent", // path-the-bronze-serpent-narration
];
