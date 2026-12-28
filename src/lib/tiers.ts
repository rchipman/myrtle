/**
 * The three award tiers, bronze to gold. One type for the bookmark tier, the
 * book seal and the passport seal. Their diamonds are drawn by TierMark
 * (components/progress/tier-mark.tsx).
 */
export type Tier = "bronze" | "silver" | "gold";

export const TIERS: readonly Tier[] = ["bronze", "silver", "gold"];

/**
 * The award metals, one set everywhere (Rob, tier-metals, 2026-12-15).
 * ink: outlines, rings and names. metal: the fill, petals and rubbed-in
 * gild (the awards' brighter silver and gold, which read as metal). The
 * journey shelf's brighter foil, for dark covers, is its own set
 * (journey-row's METAL).
 */
export const METAL: Record<Tier, { ink: string; metal: string }> = {
  bronze: { ink: "#7c4f2c", metal: "#c08a5a" },
  silver: { ink: "#6c737c", metal: "#d3d7dc" },
  gold: { ink: "#8a6a2c", metal: "#e0bd66" },
};
