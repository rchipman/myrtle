/**
 * A Path stop shows each key idea as cards, one per body paragraph: the
 * first headed by the idea's title, the rest by its `heads`. No two cards in
 * a stop may share a heading, nor use the same words in another order (Rob,
 * 2026-12-18: Ruth's stop had "Loyalty in a foreign land" twice).
 */

export type StopIdea = {
  id: string;
  title: string;
  body: readonly string[];
  heads?: readonly string[];
};

/** A heading's words, lower case and sorted, so "Ruth's choice" and "Choice, Ruth's" match. */
const words = (t: string) =>
  t
    .toLowerCase()
    .replace(/[’']/g, "'")
    .split(/[^a-z0-9']+/)
    .filter(Boolean)
    .sort()
    .join(" ");

/** The problems with a stop's card headings, one line each; empty when each card has its own. */
export function slideTitleProblems(ideas: readonly StopIdea[]): string[] {
  const problems: string[] = [];
  const seen = new Map<string, string>();
  for (const k of ideas) {
    if (k.body.length > 1 && !k.heads)
      problems.push(
        `key idea "${k.id}" has ${k.body.length} cards and no heads, so each card repeats its title`,
      );
    for (const t of [k.title, ...(k.heads ?? [])]) {
      const key = words(t);
      const first = seen.get(key);
      if (first === undefined) seen.set(key, t);
      else
        problems.push(
          first === t
            ? `two cards are headed "${t}"`
            : `"${t}" repeats "${first}" in another order`,
        );
    }
  }
  return problems;
}
