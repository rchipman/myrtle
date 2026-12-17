/**
 * The steps whose stamp has had its moment, on this device, so it plays once.
 * Marked as the celebration begins, not when it ends: a reload or a re-render
 * partway through never plays it a second time (Rob, 2026-12-17: "the stamp
 * went away before the book closed and it restamped the step").
 */
const STAMPED = "myrtle-stamped-steps";

export function stampedBefore(step: string): boolean {
  try {
    return (
      JSON.parse(localStorage.getItem(STAMPED) ?? "[]") as string[]
    ).includes(step);
  } catch {
    return false;
  }
}

export function markStamped(step: string) {
  try {
    const all = JSON.parse(localStorage.getItem(STAMPED) ?? "[]") as string[];
    if (!all.includes(step))
      localStorage.setItem(STAMPED, JSON.stringify([...all, step]));
  } catch {}
}
