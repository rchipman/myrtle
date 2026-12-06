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

/** The main action in a focus-mode bottom bar (Start reading, Next). */
export const FOCUS_PRIMARY =
  "inline-flex min-h-11 items-center gap-2 rounded-pill border border-ink bg-ink px-5 type-ui-label text-on-ink shadow-raised transition duration-200 hover:bg-ink/85 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";
/** A quiet action beside it (previous, contents). */
export const FOCUS_QUIET =
  "inline-flex min-h-11 items-center gap-2 rounded-pill px-3 type-ui-label text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
