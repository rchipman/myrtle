import { METAL } from "@/lib/tiers";

/**
 * The stamp inks and the passport's paper, apart from the stamp drawings
 * (stamp.tsx), so code that only needs a colour (path-arcs, which the
 * celebration check on every page reads) does not bring the drawings along.
 */
export const INK = {
  green: "#5d7458",
  bronze: METAL.bronze.ink,
  blue: "#3f5a80",
  red: "#8e3b33",
  silver: METAL.silver.ink,
  violet: "#5f4f80",
  gold: METAL.gold.ink,
} as const;

export const PAPER = "#f6eedd";

/** The plain ink of a traveller's stamp: dark, warm, one colour for every arc. */
export const PLAIN_INK = `color-mix(in srgb, ${INK.bronze} 45%, black)`;
/** The light end of a gilt stamp's gold. */
export const GILT_LIGHT = `color-mix(in srgb, ${METAL.gold.metal} 55%, white)`;
