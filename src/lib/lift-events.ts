/**
 * A lift (a passport, deck or card rising from a small one on the page, or
 * coming back down onto it) says so, so the little donut badge on that small
 * one can fade out before it rises and back in once it has landed, rather
 * than the lift seeming to pass through it (Rob, 2026-12-13).
 */
export const LIFT = "myrtle:lift";
/** How long the badge takes to fade; a lift waits this long before it rises. */
export const LIFT_FADE = 180;

export type LiftDetail = { from: Element; up: boolean };

/** Tell the page a lift leaves from (up) or has landed back on (down) `from`. */
export function liftFrom(from: Element | null | undefined, up: boolean) {
  if (!from) return;
  window.dispatchEvent(
    new CustomEvent<LiftDetail>(LIFT, { detail: { from, up } }),
  );
}
