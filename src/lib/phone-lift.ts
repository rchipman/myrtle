/**
 * How a thing that turns pages (a passport, a book) is lifted on a phone
 * (stamp-animation-phone-offscreen; Rob, 2026-12-26: "our auto animation
 * should just open to the appropriate page and close from it on phones to
 * avoid the awkward movment"): one page fills the screen, already open at
 * the page that matters, and is set back down from that page. Nothing
 * turns by itself; a reader's own turns keep the flip.
 */

/** Below this width an open book shows one page at a time (passport-fits-phone). */
export const SINGLE_BELOW = 700;

/** A phone, held upright or on its side. */
export const PHONE_LIFT = `(max-width: ${SINGLE_BELOW - 1}px), (max-height: 499px)`;

export const isPhoneLift = () => window.matchMedia(PHONE_LIFT).matches;

/** The shadow under a lifted book or passport (tokens.css). */
export const liftShadow = (phone: boolean) =>
  phone ? "[filter:var(--held-shadow-phone)]" : "[filter:var(--held-shadow)]";

/** The leaf (leaves turned) that shows a page, the cover being page 0. */
export const leafOf = (page: number) => Math.ceil(page / 2);

/** Kept clear at the screen's edges, in px. */
const EDGE = 16;
/** Kept clear above the page on an upright phone, where the X sits. */
const X_ROOM = 64;
/** Between the page and its caption. */
export const CAPTION_GAP = 20;

/**
 * The scale of a page `w` by `h` on a phone's screen, and how far it moves
 * up from the middle (0 or less) so its caption, `caption` px tall, stays on
 * the screen under it.
 */
export function phoneFit(
  page: { w: number; h: number },
  screen: { w: number; h: number },
  caption: number,
) {
  const top = screen.w < 500 ? X_ROOM : EDGE;
  const bottom = CAPTION_GAP + caption + EDGE + 6; // the words rise 6px as they show
  const fit = Math.max(
    0.3,
    Math.min(
      1.3,
      (screen.w - 2 * EDGE) / page.w,
      (screen.h - top - bottom) / page.h,
    ),
  );
  const under = (screen.h - page.h * fit) / 2;
  return { fit, dy: Math.min(0, under - bottom) };
}
