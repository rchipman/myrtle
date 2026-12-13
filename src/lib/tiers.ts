/**
 * The three award tiers, bronze to gold, and how many diamonds each carries
 * on a book's bar and in a test's standing. One type for the bookmark tier,
 * the book seal and the passport seal.
 */
export type Tier = "bronze" | "silver" | "gold";

export const TIERS: readonly Tier[] = ["bronze", "silver", "gold"];

/** How many diamonds a tier carries. */
export const TIER_DIAMONDS: Record<Tier, 1 | 2 | 3> = {
  bronze: 1,
  silver: 2,
  gold: 3,
};
