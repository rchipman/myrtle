/**
 * Follow along on a Path stop read aloud (path-narration-follow-along): what
 * on the page is being read at a moment of a part. A clip lights the block
 * it reads (its `at`, the block's `data-said`); a verse window lights its
 * quote and, inside it, the verse being read, from the reading's per-verse
 * times. A pause, or a part the page shows nothing for, lights nothing.
 *
 * Word by word (path-narration-word-light): a clip with word timings, and a
 * verse with the reading's own, also name the word being said, as the Bible
 * reader's Listen and read along lights it.
 */
import type { NarrationPart, Said, Timed } from "@/lib/content/stop-narration";
import { unrespell } from "@/lib/pronounce";

export type Lit = {
  at: Said;
  verse?: number;
  /** The verse's chapter in a quote that crosses chapters (0 for its
   * first): see NarrationPart's `run`. */
  run?: number;
  /** The word being said: its index in the clip's words, or in the verse's. */
  word?: number;
};

/** The last word begun by `t` (ms), or -1 before the first. A gap between
 * words keeps the word just said, as the reader does. */
export function wordAt(words: readonly Timed[], t: number) {
  if (!words.length || t < words[0][2]) return -1;
  let lo = 0;
  let hi = words.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (words[mid][2] <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** Where in its file a part starts, in ms: a verse window, or a piece of an
 * idea's clip (picture-told-after-its-own-slide). */
export const partFrom = (p: NarrationPart) =>
  p.kind === "pause" ? 0 : (p.start ?? 0);

/** How long a part plays, in ms. */
export const partLength = (p: NarrationPart) =>
  p.kind === "verses"
    ? p.end - p.start
    : p.kind === "clip"
      ? (p.end ?? p.ms) - partFrom(p)
      : p.ms;

type Clip = Extract<NarrationPart, { kind: "clip" }>;

/** The piece of a clip that goes straight on from `a`: the same file, from
 * the cut where `a` ends. */
const goesOn = (a: NarrationPart | undefined, b: NarrationPart): a is Clip =>
  a?.kind === "clip" &&
  b.kind === "clip" &&
  a.src === b.src &&
  a.end !== undefined &&
  a.end === b.start;

/**
 * Pieces of an idea's clip with no picture told between them any more (the
 * reader left the pictures out, or hides this one) are one part again, so
 * the words run straight on through the cut.
 */
export function joinPieces(parts: NarrationPart[]): NarrationPart[] {
  const out: NarrationPart[] = [];
  for (const p of parts) {
    const a = out.at(-1);
    if (p.kind === "clip" && goesOn(a, p))
      out[out.length - 1] = {
        ...a,
        end: p.end,
        ...(a.cards && p.cards && { cards: [a.cards[0], p.cards[1]] }),
      };
    else out.push(p);
  }
  return out;
}

/** Whether two parts play the same stretch of the same file (or the same rest). */
export const sameStretch = (a: NarrationPart, b: NarrationPart) =>
  a.kind === "pause" || b.kind === "pause"
    ? a === b
    : a.src === b.src &&
      partFrom(a) === partFrom(b) &&
      partLength(a) === partLength(b);

/**
 * Where the voice stands in a step's parts once the reader changes what the
 * narration includes: the part and the ms into it, in `now`, that say what
 * part `at` of `was` was saying `into` ms in. A part now left out gives way
 * to the next one kept; none kept after it, the step is done.
 */
export function samePlace(
  was: NarrationPart[],
  at: number,
  into: number,
  now: NarrationPart[],
): { part: number; into: number } {
  for (let k = at; k < was.length; k++) {
    const p = was[k];
    if (p.kind === "pause") {
      // a stop for the reader, or a moment to think: still there
      const i = p.breath ? -1 : now.indexOf(p);
      if (i >= 0) return { part: i, into: k === at ? into : 0 };
      continue;
    }
    const ms = partFrom(p) + (k === at ? into : 0);
    const i = now.findIndex(
      (q) =>
        q.kind === p.kind &&
        q.src === p.src &&
        ms >= partFrom(q) &&
        // at a cut, the piece about to start, not the one just read
        ms < partFrom(q) + partLength(q),
    );
    if (i >= 0) return { part: i, into: ms - partFrom(now[i]) };
  }
  return { part: now.length, into: 0 };
}

/** What is lit `into` ms into a part (past its start, for a verse window or
 * a piece of a clip). */
export function litAt(
  part: NarrationPart | undefined,
  into: number,
): Lit | null {
  if (!part || part.kind === "pause" || !part.at) return null;
  if (part.kind === "clip") {
    const from = partFrom(part);
    const word = part.words ? wordAt(part.words, from + into) : -1;
    // before a piece's own first word, the word before it is another slide's
    return word >= 0 && part.words![word][2] >= from
      ? { at: part.at, word }
      : { at: part.at };
  }
  if (!part.times?.length) return { at: part.at };
  // the last verse begun by now (before the first, the first), on the quote
  // that shows it
  const now = part.start + Math.max(0, into);
  let at = part.times[0];
  for (const t of part.times) if (t.start <= now) at = t;
  // a verse no quote on the page shows lights nothing
  if (at.at === null) return null;
  const word = at.words ? wordAt(at.words, now) : -1;
  return {
    at: at.at ?? part.at,
    verse: at.v,
    ...(part.run !== undefined && { run: part.run }),
    ...(word >= 0 && { word }),
  };
}

/** The same lit part, as one string, to tell when it changes (the word
 * left out: it moves many times a second and is lit apart). */
export const litKey = (lit: Lit | null) =>
  lit ? `${lit.at}#${lit.run ?? ""}:${lit.verse ?? ""}` : "";

/**
 * A verse's pieces on the page (data-v, SpeechText) under `root`. In a
 * quote that crosses chapters the verse numbers start again in each, so
 * with a `run` only the pieces in that chapter count: a chapter begins
 * where a quote's verse numbers fall back.
 */
export function versePieces(
  root: HTMLElement,
  verse: number,
  run?: number,
): HTMLElement[] {
  if (run === undefined)
    return [...root.querySelectorAll<HTMLElement>(`[data-v="${verse}"]`)];
  // each translation's quote counts its chapters apart
  const quotes = [...root.querySelectorAll<HTMLElement>("blockquote")];
  return (quotes.length ? quotes : [root]).flatMap((q) => {
    let at = 0;
    let last = 0;
    return [...q.querySelectorAll<HTMLElement>("[data-v]")].filter((el) => {
      const v = Number(el.dataset.v);
      if (v < last) at++;
      last = v;
      return at === run && v === verse;
    });
  });
}

/** A word as the page shows it: letters and digits, apostrophes inside, and
 * a hyphen (plain, non-breaking or soft) joining letters into one word, as
 * the clip timings keep "seventy-five" and "go-between". A hyphen before a
 * digit separates: a verse range, "42:1-4", is said "1 to 4" (go-further-
 * narrated). En and em dashes still separate. */
export const SHOWN_WORD =
  /[\p{L}\p{N}'’]+(?:[-\u2011\u00AD](?=[\p{L}'’])[\p{L}\p{N}'’]+)*/gu;

/** The elements a block's words are laid out in, one under another: a word
 * never runs from one into the next (word-light-possessives-hyphens). */
export const TEXT_BLOCK =
  "p, li, dt, dd, div, blockquote, figcaption, h1, h2, h3, h4, h5, h6, td, th";

/**
 * A block's text nodes as one string, and where each node starts in it. Two
 * nodes in different text blocks (TEXT_BLOCK: a claim's badge above its
 * line, a position's label above its view) are kept apart by a line break,
 * though the markup puts no space between them: joined bare, "Both Joseph's"
 * and "Both trace…" made one word, "Joseph'sBoth", and the line's first
 * word never lit (word-light-possessives-hyphens). Nodes in one block (a
 * drop cap's letter and the rest of its word) join as they are.
 */
export function joinText(nodes: readonly { data: string; block: unknown }[]) {
  const starts: number[] = [];
  let all = "";
  nodes.forEach((n, i) => {
    if (i > 0 && n.block !== nodes[i - 1].block) all += "\n";
    starts.push(all.length);
    all += n.data;
  });
  return { all, starts };
}

/**
 * Which shown word each of a clip's timed words is (alignWords), where the
 * timings may split one written word: the aligner times "Alcázar" as "Alc"
 * and "zar", and could part "Luke's" or "son-in-law" the same way. Pieces
 * with nothing but letters, apostrophes or hyphens between them are put back
 * into the word they were cut from before matching, and each piece lights
 * that whole word (word-light-possessives-hyphens). An accented letter the
 * aligner left off either end, as "Doré" timed as "Dor", is put back too.
 */
export function alignTimed(
  text: string,
  timed: readonly (readonly number[])[],
  shown: readonly string[],
) {
  const whole: string[] = [];
  const of: number[] = [];
  let start = 0;
  timed.forEach(([from, to], i) => {
    const gap = i > 0 ? text.slice(timed[i - 1][1], from) : " ";
    const end = to + (/^[\p{L}\p{M}]+/u.exec(text.slice(to))?.[0].length ?? 0);
    if (
      i > 0 &&
      timed[i - 1][1] <= from &&
      /^[\p{L}\p{M}'’\-\u2011]*$/u.test(gap)
    )
      whole[whole.length - 1] = text.slice(start, end);
    else {
      const before = i > 0 ? gap : text.slice(0, from);
      start = from - (/[\p{L}\p{M}]+$/u.exec(before)?.[0].length ?? 0);
      whole.push(text.slice(start, end));
    }
    of.push(whole.length - 1);
  });
  const map = alignWords(whole, shown);
  return of.map((k) => map[k]);
}

/**
 * When each block a clip reads begins, in ms (question-choices-lit-as-read:
 * the answer row being read). `block` is the block each timed word was found
 * in. A block begins with its sentence, not its first matched word: "chapter
 * 1, verse 12, about the factions" is shown as "1:12, about the factions".
 * One with no word matched ("38,000") begins at the next sentence said.
 */
export function blockStarts(
  text: string,
  timed: readonly (readonly number[])[],
  block: readonly (number | undefined)[],
  count: number,
): Array<number | undefined> {
  const opens = (i: number) =>
    i === 0 ||
    /[.?!…]["'”’)]*\s/u.test(text.slice(timed[i - 1][1], timed[i][0]));
  const starts: Array<number | undefined> = [];
  // the last word known to be the block before's
  let end = -1;
  // where the block before began: a sentence is walked back to from past it,
  // not from `end`, as a word both blocks say may be matched to the wrong one
  let from = -1;
  for (let b = 0; b < count; b++) {
    let at = block.indexOf(b);
    if (at >= 0) while (at > from + 1 && !opens(at)) at--;
    else {
      at = end + 1;
      while (at < timed.length && !(opens(at) && block[at] === undefined)) at++;
      // the next block's words reached: nothing here was this one's
      const next = block.findIndex((x) => x !== undefined && x > b);
      if (at >= timed.length || (next >= 0 && at > next)) {
        starts.push(undefined);
        continue;
      }
    }
    starts.push(timed[at][2]);
    from = at;
    end = Math.max(at, block.lastIndexOf(b));
  }
  return starts;
}

/** A word as compared between what is said and what is shown: lower case,
 * letters and digits only (curly and straight apostrophes alike dropped). */
export const plain = (w: string) =>
  w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/**
 * Which shown word each said word is: its index in `shown`, or -1 where the
 * page doesn't show it. The clip's text is the page's text as spoken (a title
 * read first, markdown, refs and notes left out), so the two are matched as
 * the longest run of words they share in order: a title read out ("A new
 * heaven…", "The valley of dry bones. The hand…") is passed over, and the
 * page's words light when the text itself reaches them.
 */
export function alignWords(said: readonly string[], shown: readonly string[]) {
  const a = said.map((w) => plain(unrespell(w)));
  const b = shown.map(plain);
  const n = a.length;
  const m = b.length;
  const w = m + 1;
  // best[i * w + j]: the most words a[i..] and b[j..] share in order
  const best = new Int32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      best[i * w + j] =
        a[i] && a[i] === b[j]
          ? best[(i + 1) * w + j + 1] + 1
          : Math.max(best[(i + 1) * w + j], best[i * w + j + 1]);
  const out = new Array<number>(n).fill(-1);
  let i = 0;
  let j = 0;
  // a said word is matched only when passing over it would lose a match:
  // on a tie it is a word the page doesn't show here (a title read first
  // that opens as the text does), and the page's word waits for its own.
  // Likewise a shown word is taken only when passing over it would lose
  // one: the same word shown earlier and not said (a claim's ref line,
  // "Mark 1:21", above "Mark says…") is left dark, and the said word lights
  // its own (word-light-possessives-hyphens)
  while (i < n && j < m) {
    const here = best[i * w + j];
    if (best[(i + 1) * w + j] === here) i++;
    else if (a[i] && a[i] === b[j] && best[i * w + j + 1] !== here)
      out[i++] = j++;
    else j++;
  }
  return out;
}
