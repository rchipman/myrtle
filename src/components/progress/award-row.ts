/** The classes the Awards page's Bible and Decks panels share. */

/** A row: its name and standing, then its awards beside them at full width. */
export const ROW =
  "grid grid-cols-[minmax(0,1fr)] gap-(--space-3) py-(--space-5) @5xl:grid-cols-[13rem_minmax(0,1fr)] @5xl:items-center";
/** A row's awards: side by side, or swiped sideways where they don't fit. */
export const AWARDS =
  "grid gap-(--space-2) [scrollbar-width:none] @max-5xl:-mx-(--pad) @max-5xl:flex @max-5xl:snap-x @max-5xl:snap-mandatory @max-5xl:scroll-px-(--pad) @max-5xl:overflow-x-auto @max-5xl:px-(--pad)";
export const AWARD =
  "flex flex-col items-center gap-(--space-1) text-center @max-5xl:w-32 @max-5xl:shrink-0 @max-5xl:snap-start";
export const AWARD_NAME = "font-reading text-xs leading-tight @5xl:text-sm";
/** The panel round the rows. */
export const AWARD_PANEL =
  "@container px-(--pad) py-5 [--pad:1.25rem] sm:[--pad:1.5rem]";
/** To come: its own drawing, only fainter. On ink the cream disc would still
 * glow at 35%; the dark wax doesn't. */
export const FAINT = "opacity-35 grayscale ink:opacity-20";
/** A card to come. Its painting is dark where a stamp's disc is light, so on
 * ink it needs more, and a firmer edge, to stand as clear as a faint stamp. */
export const FAINT_CARD = "opacity-35 grayscale ink:opacity-40";
/** Room for a section's name over two lines, so the row's counts line up:
 * three to a row, every name fits on one. */
export const sectionNameLines = (perRow: number) =>
  perRow > 3 ? "min-h-[2lh]" : "@max-5xl:min-h-[2lh]";
