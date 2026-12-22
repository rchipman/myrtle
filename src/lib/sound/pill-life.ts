/**
 * When the corner sound pill comes and goes (sound-widget-lifetime; Rob,
 * 2026-12-20: "once it shows up it never goes away", then "yea both makes
 * sense"). It shows once sound has played, as before. Its close button
 * stops the sound and puts it away until something plays again; left paused
 * for two minutes it slides away on its own, and playing anything brings it
 * back. Pointing at it while paused starts the two minutes again. Pure, so
 * the rule is tested without a browser.
 */

/** How long the pill waits, paused, before it slides away. */
export const PAUSED_AWAY_MS = 2 * 60 * 1000;

export type PillLife = {
  /** The reader closed it: away until something plays. */
  closed: boolean;
  /** When the sound last stopped, or null while it plays. */
  pausedSince: number | null;
};

export type PillEvent =
  | { type: "playing" }
  | { type: "paused"; at: number }
  /** Beds came (back) paused: their own two minutes, a close kept. */
  | { type: "shown"; at: number }
  | { type: "touched"; at: number }
  | { type: "closed" };

export const PILL_START: PillLife = { closed: false, pausedSince: null };

export function pillLife(s: PillLife, e: PillEvent): PillLife {
  switch (e.type) {
    case "playing":
      return PILL_START;
    case "paused":
      return { ...s, pausedSince: s.pausedSince ?? e.at };
    case "shown":
      return { ...s, pausedSince: e.at };
    case "touched":
      return s.pausedSince === null ? s : { ...s, pausedSince: e.at };
    case "closed":
      return { ...s, closed: true };
  }
}

/** True when the pill is away at `now`. */
export function pillGone(s: PillLife, now: number) {
  return (
    s.closed ||
    (s.pausedSince !== null && now - s.pausedSince >= PAUSED_AWAY_MS)
  );
}

/** How long until a paused pill slides away, or null when it won't. */
export function pillAwayIn(s: PillLife, now: number) {
  if (s.closed || s.pausedSince === null) return null;
  return Math.max(0, s.pausedSince + PAUSED_AWAY_MS - now);
}
