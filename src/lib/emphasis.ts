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

/**
 * Dialogue in idea prose: words in curly double quotes that someone says,
 * shown in bold so speech stands out from narration. A quote counts when it
 * reads as an utterance: four words or more, ending in "!" or "?", or two
 * words or more ending in a comma (speech the sentence carries on around:
 * prays to “Abba, Father,” asking…). A short quote ("deacon", "propitiation")
 * is a word being discussed and stays plain.
 * The range includes the quote marks.
 */
export function isUtterance(inner: string): boolean {
  const t = inner.trim();
  if (!t) return false;
  const words = t.split(/\s+/).length;
  return (
    words >= 4 || /[!?][’']?[,.]?$/.test(t) || (words >= 2 && t.endsWith(","))
  );
}

/** `[start, end)` ranges of the dialogue in a paragraph's plain text. */
export function dialogueRanges(text: string): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let open = -1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "“") {
      if (open >= 0) return []; // nested or unbalanced: leave it plain
      open = i;
    } else if (c === "”") {
      if (open < 0) return [];
      if (isUtterance(text.slice(open + 1, i))) out.push([open, i + 1]);
      open = -1;
    }
  }
  return open >= 0 ? [] : out;
}

/** A run of an emphasised paragraph, with whether it is dialogue. */
export type Marked<T> = Emphasised<T> & { dialogue: boolean };

/**
 * Marks the dialogue in runs from `emphasise`. String runs are cut at the
 * edges of each quote; any other part (a Then & Now chip) is dialogue when it
 * starts inside one. `textOf` gives such a part's text, for the offsets.
 */
export function markDialogue<T>(
  runs: ReadonlyArray<Emphasised<string | T>>,
  textOf: (part: T) => string,
): Array<Marked<string | T>> {
  const len = (p: string | T) => (typeof p === "string" ? p : textOf(p)).length;
  const ranges = dialogueRanges(
    runs
      .map((r) => (typeof r.part === "string" ? r.part : textOf(r.part)))
      .join(""),
  );
  const inside = (at: number) => ranges.some(([s, e]) => at >= s && at < e);
  const out: Array<Marked<string | T>> = [];
  let at = 0;
  for (const r of runs) {
    const n = len(r.part);
    if (typeof r.part !== "string") {
      out.push({ ...r, dialogue: inside(at) });
    } else {
      // Cut at every range edge that falls inside this run.
      const cuts = [0, n];
      for (const [s, e] of ranges)
        for (const x of [s - at, e - at]) if (x > 0 && x < n) cuts.push(x);
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length - 1; i++) {
        if (cuts[i] === cuts[i + 1]) continue;
        out.push({
          part: r.part.slice(cuts[i], cuts[i + 1]),
          strong: r.strong,
          dialogue: inside(at + cuts[i]),
        });
      }
    }
    at += n;
  }
  return out;
}
