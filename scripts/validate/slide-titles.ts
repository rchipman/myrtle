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

/**
 * The problems with the titles in a key idea's own deck, one line each: every
 * paragraph after the first has a heading, its `deeperHeads` are one for each
 * deeper paragraph or none yet, and no two pages share a title
 * (idea-slide-titles).
 */
export function deckTitleProblems(
  k: StopIdea & {
    deeper: readonly string[];
    deeperHeads?: readonly string[];
  },
): string[] {
  const problems: string[] = [];
  if (k.deeperHeads && k.deeperHeads.length !== k.deeper.length)
    problems.push(
      `${k.deeperHeads.length} deeperHeads for ${k.deeper.length} deeper paragraphs: write one for each`,
    );
  const own = k.deeperHeads?.find((t) => words(t) === words("More to know"));
  if (own) problems.push(`"${own}" is what a page with no title says`);
  // one paragraph needs no heads, but its deeper titles are still checked
  const heads = k.heads ?? (k.body.length > 1 ? undefined : []);
  return [
    ...problems,
    ...slideTitleProblems([
      { ...k, heads: heads && [...heads, ...(k.deeperHeads ?? [])] },
    ]),
  ];
}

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
