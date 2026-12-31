/**
 * Which cards have had their moment (CardCelebration), on this device: a card
 * is celebrated once, whether a Path stop's Check or its idea's own deck gave
 * it, and never again in the other place.
 */
const CELEBRATED = "myrtle:cards-celebrated";

function all(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(CELEBRATED) ?? "[]");
    return Array.isArray(kept) ? (kept as string[]) : [];
  } catch {
    return [];
  }
}

/** Whether a card's moment has played already. */
export const celebrated = (idea: string) => all().includes(idea);

export function markCelebrated(idea: string) {
  const had = all();
  if (had.includes(idea)) return;
  try {
    localStorage.setItem(CELEBRATED, JSON.stringify([...had, idea]));
  } catch {}
}
