/**
 * Shared class strings for the design system's layout and card rules
 * (docs/design-system/README.md: "Layout & composition", "Cards").
 */

/** Page container: container-max content width, gutters 24 / 48 / 80px. */
export const CONTAINER =
  "mx-auto box-content max-w-container-max px-6 md:px-12 lg:px-20";

/** Card: surface-raised, 1px rule border, radius-md, shadow-raised, space-5 padding. */
export const CARD =
  "rounded-md border border-rule bg-surface-raised p-(--space-5) shadow-raised";

/** A clickable card: lifts 2px to shadow-lift on hover (200ms). */
export const CARD_LINK = `${CARD} block transition duration-200 hover:shadow-lift motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none`;

