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

/**
 * The reader's panels as one sheet (design review, Rob 2026-12-15): on a
 * phone a bottom sheet up to 85% of the screen; on wider screens SHEET_SIDE
 * slides it out from the right. Reading settings keeps its anchored desktop
 * shape over SHEET. For a <dialog> opened with showModal().
 */
export const SHEET =
  "fixed inset-x-0 top-auto bottom-0 m-0 max-h-[85dvh] w-full max-w-none flex-col overflow-hidden rounded-t-2xl border border-rule bg-surface-raised p-0 text-left whitespace-normal text-ink shadow-card open:flex backdrop:bg-black/25";
export const SHEET_SIDE =
  "sm:inset-y-0 sm:right-0 sm:left-auto sm:h-dvh sm:max-h-none sm:w-[30rem] sm:rounded-none sm:rounded-l-2xl";

/**
 * A small pill beside a title or a reference: Draft, an echo's strength and
 * tags. Sentence case, never tracked capitals on a reader page (design
 * review, Rob 2026-12-15); the passport's small capitals are its own look.
 */
export const BADGE =
  "inline-flex items-center rounded-full border px-2 py-0.5 align-middle font-ui text-xs leading-none font-normal tracking-normal normal-case not-italic";

/** Card: a raised panel with space-5 padding. */
export const CARD = `${PANEL_RAISED} p-(--space-5)`;

/** A clickable card: lifts 2px to shadow-lift on hover (200ms). */
export const CARD_LINK = `${CARD} block transition duration-200 hover:shadow-lift motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none`;

/** Kicker: the small-caps line over a title or a group (type-kicker). */
export const KICKER = "type-kicker text-ink";

/** A heading inside a card or panel. A page's sections use SectionHeading. */
export const PANEL_HEADING = "type-ui-heading text-ink";

/**
 * A quiet underlined link, 44px to tap: the Account band's progress file, the
 * account offer's Sign in and the level-up row's Keep my portrait.
 */
export const QUIET_LINK =
  "link-underline inline-flex min-h-11 cursor-pointer items-center gap-(--space-2) type-ui-label text-ink focus-visible:outline-2 focus-visible:outline-focus";
