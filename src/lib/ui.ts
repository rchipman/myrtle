/**
 * Shared class strings for the design system's layout and card rules
 * (docs/design-system/README.md: "Layout & composition", "Cards").
 */

/** Page container: container-max content width, gutters 24 / 48 / 80px. */
export const CONTAINER =
  "mx-auto box-content max-w-container-max px-6 md:px-12 lg:px-20";

/**
 * Panels: one box recipe in three tones; padding is the caller's.
 * - raised: a thing on the page (a card, a quiz, a map frame).
 * - inset: a quiet box inside a page or card (a note, an aside).
 * - floating: over the page (popovers, hover cards, toasts, docks).
 * Pass them through cn() so a caller's bg/95 or blur wins.
 */
export const PANEL_RAISED =
  "rounded-md border border-rule bg-surface-raised shadow-raised";
export const PANEL_INSET = "rounded-md border border-rule bg-surface-sunken";
export const PANEL_FLOATING =
  "rounded-2xl border border-rule bg-surface-raised shadow-lift";

/** Card: a raised panel with space-5 padding. */
export const CARD = `${PANEL_RAISED} p-(--space-5)`;

/** A clickable card: lifts 2px to shadow-lift on hover (200ms). */
export const CARD_LINK = `${CARD} block transition duration-200 hover:shadow-lift motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none`;

/** Kicker: the small-caps line over a title or a group (type-kicker). */
export const KICKER = "type-kicker text-ink";

/** A heading inside a card or panel. A page's sections use SectionHeading. */
export const PANEL_HEADING = "type-ui-heading text-ink";
