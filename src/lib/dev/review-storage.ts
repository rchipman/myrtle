/**
 * The storage half of review states (review-state.ts builds them): the keys,
 * the reader's own keys, and the exact restore. Kept apart and light, so the
 * bar every page shows (components/dev/review-state-bar.tsx) loads none of
 * the recipe builder.
 */

export const REVIEW_SAVED_KEY = "tfl-review:saved";
export const REVIEW_ACTIVE_KEY = "tfl-review:active";
export const REVIEW_CHANGE_EVENT = "tfl-review-change";

/** The reader's own keys: everything Myrtle stores starts "myrtle". */
export const isReaderKey = (k: string) => k.startsWith("myrtle");

/** Every reader key and its stored value, as they stand. */
export function readerKeys(storage: Storage): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && isReaderKey(k)) out[k] = storage.getItem(k) ?? "";
  }
  return out;
}

export function clearReader(storage: Storage) {
  for (const k of Object.keys(readerKeys(storage))) storage.removeItem(k);
}

export type ActiveReview = { presets: string[]; at: number };

/** The review state in force, or null when the reader is on their own reading. */
export function activeReview(storage: Storage): ActiveReview | null {
  try {
    const v = JSON.parse(storage.getItem(REVIEW_ACTIVE_KEY) ?? "null");
    return v && Array.isArray(v.presets) ? (v as ActiveReview) : null;
  } catch {
    return null;
  }
}

/**
 * Puts the reader's own keys back exactly as they were set aside, and ends
 * the review state. False when nothing was set aside.
 */
export function restoreOwnReading(storage: Storage): boolean {
  const raw = storage.getItem(REVIEW_SAVED_KEY);
  if (raw === null) {
    storage.removeItem(REVIEW_ACTIVE_KEY);
    return false;
  }
  const saved = JSON.parse(raw) as { keys: Record<string, string> };
  clearReader(storage);
  for (const [k, v] of Object.entries(saved.keys)) storage.setItem(k, v);
  storage.removeItem(REVIEW_SAVED_KEY);
  storage.removeItem(REVIEW_ACTIVE_KEY);
  return true;
}
