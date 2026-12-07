/**
 * Words of God and of Jesus in scripture text. Pure, so it is unit-tested and
 * can run on the server or in the browser.
 *
 * Two sources mark who is speaking:
 *  - Jesus: the BSB's own words-of-Jesus markup, imported as `wj` character
 *    ranges on each verse (scripts/import-bible.ts). `wjQuoteRanges` maps them
 *    into a quote, which may span several verses or skip words with an ellipsis.
 *  - God: no edition marks it, so content authors it: `speech` on a quote lists
 *    exact excerpts of the quote text (`findSpeechRanges`).
 * `speechSegments` then splits the text into runs for rendering.
 */

export const SPEAKERS = ["god", "jesus"] as const;
export type Speaker = (typeof SPEAKERS)[number];

/** Authored: `text` is an exact excerpt of the quote it belongs to. */
export type SpeechSpan = { who: Speaker; text: string };
/** A [start, end) character range of a text and who speaks it: God or Jesus,
 * or (no `who`) anyone else, set as dialogue. */
export type SpeechRange = { who?: Speaker; start: number; end: number };
/** A run of text: spoken by God or Jesus when `who` is set, by someone else
 * when `said` (Rob, 2026-12-07: a quote sets dialogue as the reader does). */
export type SpeechSegment = { text: string; who?: Speaker; said?: true };

/**
 * Where each authored span sits in `text`. A span is looked for after the
 * previous one first (so a phrase said twice is found in order), then from the
 * start. Spans that aren't in the text are dropped; the validator reports them.
 */
export function findSpeechRanges(
  text: string,
  spans: readonly SpeechSpan[],
): SpeechRange[] {
  const out: SpeechRange[] = [];
  let from = 0;
  for (const s of spans) {
    if (!s.text) continue;
    let at = text.indexOf(s.text, from);
    if (at < 0) at = text.indexOf(s.text);
    if (at < 0) continue;
    out.push({ who: s.who, start: at, end: at + s.text.length });
    from = at + s.text.length;
  }
  return out;
}

/**
 * Splits `text` into plain and spoken runs. Ranges are applied in order and
 * the first to claim a character keeps it, so overlaps never double up; ranges
 * are clamped to the text. Neighbouring runs by the same speaker merge.
 */
export function speechSegments(
  text: string,
  ranges: readonly SpeechRange[],
): SpeechSegment[] {
  // the first range to claim a character keeps it
  const owner: Array<SpeechRange | undefined> = new Array(text.length);
  for (const r of ranges)
    for (let i = Math.max(0, r.start); i < Math.min(text.length, r.end); i++)
      owner[i] ??= r;
  const kind = (r?: SpeechRange) => (r ? (r.who ?? "said") : "");
  const out: SpeechSegment[] = [];
  for (let i = 0; i < text.length;) {
    let j = i + 1;
    while (j < text.length && kind(owner[j]) === kind(owner[i])) j++;
    const piece = text.slice(i, j);
    const r = owner[i];
    out.push(
      !r
        ? { text: piece }
        : r.who
          ? { text: piece, who: r.who }
          : { text: piece, said: true },
    );
    i = j;
  }
  return out;
}

/** Whether any segment is spoken. */
export const hasSpeech = (segments: readonly SpeechSegment[] | undefined) =>
  !!segments?.some((s) => s.who || s.said);
/** Whether any segment is God's or Jesus's (the gold legend is for these). */
export const hasDivine = (segments: readonly SpeechSegment[] | undefined) =>
  !!segments?.some((s) => s.who);

// ---------- Words of Jesus in a quote ----------

/** Quotation-mark style is normalised, as the verbatim check does (length kept). */
const fold = (s: string) => s.replace(/[“”„‟″]/g, '"').replace(/[‘’‚‛′]/g, "'");

/**
 * The passage index of each character of `quote`, or undefined for characters
 * that aren't in the passage (an ellipsis, a collapsed run of spaces). Null if
 * the quote isn't a verbatim excerpt (the validator reports that case).
 */
export function alignQuote(
  quote: string,
  passage: string,
): Array<number | undefined> | null {
  const target = fold(passage);
  const map: Array<number | undefined> = new Array(quote.length);
  let from = 0;
  let pieceStart = 0;
  const gaps = [...quote.matchAll(/\s*(?:…|\.\.\.)\s*/g)];
  for (const gap of [...gaps, null]) {
    const pieceEnd = gap ? gap.index : quote.length;
    // The piece with whitespace collapsed and trimmed, and where each char came from.
    let norm = "";
    const at: number[] = [];
    for (let i = pieceStart; i < pieceEnd; i++) {
      const c = quote[i];
      if (/\s/.test(c)) {
        if (norm && !norm.endsWith(" ")) {
          norm += " ";
          at.push(i);
        }
      } else {
        norm += fold(c);
        at.push(i);
      }
    }
    if (norm.endsWith(" ")) {
      norm = norm.slice(0, -1);
      at.pop();
    }
    if (norm) {
      const found = target.indexOf(norm, from);
      if (found < 0) return null;
      at.forEach((qi, k) => (map[qi] = found + k));
      from = found + norm.length;
    }
    if (gap) pieceStart = gap.index + gap[0].length;
  }
  return map;
}

/**
 * Words-of-Jesus ranges in a quote taken from `verses` (the quote's passage,
 * omitted verses left out), whose texts are joined by a space as the verbatim
 * check joins them. Unaligned characters inside a spoken run (a collapsed
 * space, an ellipsis) join the run; at its edges they stay plain.
 */
export function wjQuoteRanges(
  quote: string,
  verses: ReadonlyArray<{
    text: string;
    wj?: ReadonlyArray<readonly [number, number]>;
  }>,
): SpeechRange[] {
  if (!verses.some((v) => v.wj?.length)) return [];
  const passage = verses.map((v) => v.text).join(" ");
  const spoken: boolean[] = new Array(passage.length).fill(false);
  let offset = 0;
  verses.forEach((v, i) => {
    for (const [s, e] of v.wj ?? [])
      for (let k = s; k < e; k++) spoken[offset + k] = true;
    offset += v.text.length;
    // The joining space is spoken when the words on both sides are.
    if (i < verses.length - 1) {
      spoken[offset] =
        spoken[offset - 1] && !!verses[i + 1].wj?.some(([s]) => s === 0);
      offset += 1;
    }
  });

  const map = alignQuote(quote, passage);
  if (!map) return [];
  const on: boolean[] = map.map((p) => (p === undefined ? false : spoken[p]));
  // Fill unaligned characters that sit between two spoken ones.
  for (let i = 0; i < quote.length; i++) {
    if (map[i] !== undefined) continue;
    let j = i;
    while (j < quote.length && map[j] === undefined) j++;
    const fill = i > 0 && on[i - 1] && j < quote.length && on[j];
    for (let k = i; k < j; k++) on[k] = fill;
    i = j;
  }
  const out: SpeechRange[] = [];
  for (let i = 0; i < quote.length; i++) {
    if (!on[i]) continue;
    let j = i;
    while (j < quote.length && on[j]) j++;
    out.push({ who: "jesus", start: i, end: j });
    i = j;
  }
  return out;
}
