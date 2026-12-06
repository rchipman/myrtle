/**
 * `**key phrase**` emphasis in an idea's `body` and `deeper` paragraphs: the
 * one phrase a reader should carry away, set in bold. Pure, so it is
 * unit-tested and shared by the renderers, the style lint and the validator.
 *
 * Markers come in pairs within a paragraph. A paragraph with an odd number of
 * them is shown as written (asterisks and all) and the validator rejects it.
 */

const MARK = /\*\*/g;

/** The paragraph with its emphasis markers removed, for word counts and lint. */
export const stripEmphasis = (s: string) => s.replace(MARK, "");

/** How many `**` markers a paragraph has. */
const markers = (s: string) => s.match(MARK)?.length ?? 0;

/** Whether every `**` has a partner. */
export const emphasisBalanced = (s: string) => markers(s) % 2 === 0;

/** The emphasised phrases of a balanced paragraph, in order. */
export function emphasisPhrases(s: string): string[] {
  if (!emphasisBalanced(s)) return [];
  return s.split(MARK).filter((_, i) => i % 2 === 1);
}

/** One piece of a paragraph and whether it is emphasised. */
export type Emphasised<T> = { part: T; strong: boolean };

/**
 * Splits a paragraph that has already been cut into pieces (plain strings,
 * and other parts such as Then & Now chips) at its `**` markers. Emphasis may
 * run across pieces: a chip inside a bold phrase comes back `strong`. When the
 * markers don't pair up, the pieces come back untouched and plain.
 */
export function emphasise<T>(
  parts: ReadonlyArray<string | T>,
): Array<Emphasised<string | T>> {
  const total = parts.reduce<number>(
    (n, p) => n + (typeof p === "string" ? markers(p) : 0),
    0,
  );
  if (total === 0 || total % 2 === 1)
    return parts.map((part) => ({ part, strong: false }));
  const out: Array<Emphasised<string | T>> = [];
  let strong = false;
  for (const p of parts) {
    if (typeof p !== "string") {
      out.push({ part: p, strong });
      continue;
    }
    p.split(MARK).forEach((text, i) => {
      if (i > 0) strong = !strong;
      if (text) out.push({ part: text, strong });
    });
  }
  return out;
}
