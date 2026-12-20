/**
 * The one offer to save progress to an account (account-save-offer, Rob
 * 2026-12-20: "once they have progress we will ask them if they want to save
 * it"). Shown on My Journey, the natural pause after progress, never in the
 * reader or on a Path, and never as anything that covers the page.
 *
 * Its key goes in the progress `seen` map like a celebration's, so Not now
 * (or Sign in) hides it for good, and on every device the reader syncs.
 */
export const ACCOUNT_OFFER_KEY = "note:account-offer";

/** Chapters read that count as real progress without an award yet. */
export const OFFER_CHAPTERS = 3;

export function shouldOfferAccount({
  available,
  signedIn,
  awardsEarned,
  chaptersRead,
  seen,
}: {
  /** Sign-in is open to this reader (accounts on; later, an invite code). */
  available: boolean;
  signedIn: boolean;
  awardsEarned: number;
  chaptersRead: number;
  seen: Record<string, number>;
}): boolean {
  if (!available || signedIn || ACCOUNT_OFFER_KEY in seen) return false;
  return awardsEarned > 0 || chaptersRead >= OFFER_CHAPTERS;
}
