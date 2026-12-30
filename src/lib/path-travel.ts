/**
 * The move from one Path stop to the next goes through the Path board: the
 * deck slides down, the board travels from this stop to the next, the next
 * stop's deck slides up. The two ends tell each other through sessionStorage
 * (a flag that goes stale in seconds), so a reload never replays it.
 */
const TRAVEL_KEY = "myrtle-path-travel";
const DECK_UP_KEY = "myrtle-path-deck-up";
/** A flag older than this is a leftover, not a move in progress. */
const FRESH_MS = 60_000;

export type Travel = { from: string; to: string };

/** False when storage is blocked: the caller goes straight to the stop. */
function put(key: string, value: object) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ...value, at: Date.now() }));
    return true;
  } catch {
    return false;
  }
}

function take<T>(key: string, keep = false): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    if (!keep) sessionStorage.removeItem(key);
    const v = JSON.parse(raw) as T & { at: number };
    return Date.now() - v.at < FRESH_MS ? v : null;
  } catch {
    return null;
  }
}

/** Looks without clearing: the board's first render, before its effect takes it. */
export const peekTravel = () => take<Travel>(TRAVEL_KEY, true);

/** The deck is going down: the board should travel from `from` to `to`. */
export const startTravel = (t: Travel) => put(TRAVEL_KEY, t);
/** The board reads it once, as it opens. */
export const takeTravel = () => take<Travel>(TRAVEL_KEY);
/** The board is done: the stop `to` should slide its deck up. */
export const markDeckUp = (to: string) => put(DECK_UP_KEY, { to });
/** The stop reads it once, as it opens: true when it should slide up. */
export const takeDeckUp = (session: string) =>
  take<{ to: string }>(DECK_UP_KEY)?.to === session;

const LISTEN_KEY = "myrtle-path-listen";
/** Play pressed on the board: the stop `to` starts its narration as its
 * deck lands (path-narration-play-from-stepper). */
/** Storage blocked: held in memory, which the move within the app keeps. */
let listenHeld: { to: string; at: number } | null = null;
export const markListen = (to: string) => {
  listenHeld = put(LISTEN_KEY, { to }) ? null : { to, at: Date.now() };
};
/** The stop's narrator reads it once, as it opens. */
export const takeListen = (session: string) => {
  const held = listenHeld;
  listenHeld = null;
  if (held) return held.to === session && Date.now() - held.at < FRESH_MS;
  return take<{ to: string }>(LISTEN_KEY)?.to === session;
};

export const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The window's least height for a stop to show whole between the bars; a
 * phone on its side goes from deck to deck. */
const MOVE_MIN = 512;
/** The board plays the move. The deck asks too, so its bars never grow in for
 * a board that won't show. */
export const moveShows = () =>
  !reducedMotion() && window.innerHeight >= MOVE_MIN;

/**
 * The page can't scroll while the deck slides: past the window's foot it would
 * make a page to scroll to. An animation, so it lets go by itself when the
 * deck is up; going down it holds (`forwards`) until cancelled, as the deck
 * does.
 */
export const holdPage = (ms: number, fill: FillMode = "none") =>
  document.documentElement.animate(
    { overflow: ["hidden", "hidden"] },
    { duration: ms, fill },
  );
