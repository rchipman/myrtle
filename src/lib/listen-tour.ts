/**
 * The tour of listening, shown the first time a reader starts a reading
 * aloud (Rob, 2026-12-08: "we're gonna need a tour of how the listening mode
 * works across the site since we're hiding so many features", started "when
 * the person first decides to start listening"). It can be opened again from
 * the mini player.
 */
const SEEN = "myrtle:listen-tour";
export const LISTEN_TOUR = "myrtle:listen-tour";

/** A reading began: the tour, once ever. */
export function startedListening() {
  try {
    if (localStorage.getItem(SEEN)) return;
    localStorage.setItem(SEEN, "seen");
  } catch {
    return;
  }
  openListenTour();
}

export function openListenTour() {
  window.dispatchEvent(new Event(LISTEN_TOUR));
}
