/**
 * The BSB's tagged dialogue (content/speech/) carried onto the KJV wording,
 * so the KJV can set speech the way the BSB does: God's and Jesus's words in
 * gold, everyone else's in bold with the speaker on hover.
 *
 *   content/speech-kjv/<book id>/<chapter>.json   (scripts/speech/carry-to-kjv.ts)
 *
 * The KJV prints no quotation marks, so each quote is placed verse by verse:
 *  - a verse wholly inside a BSB quote is wholly inside the KJV quote;
 *  - where a quote starts or ends inside a verse, the KJV verse is cut at its
 *    punctuation into short runs, and each run is given to the narration or
 *    to one of the verse's quotes by the words it shares with each (after
 *    folding old forms: "saith" is "say", "thee" is "you"), helped by the
 *    words that bring speech in ("and said unto him,", "saying,").
 * A boundary the words don't settle clearly is kept but marked `unsure`.
 *
 * Pure: no file access, so it is unit-tested.
 */
import type { TaggedQuote, VerseAt } from "./speech-tags";

/** A BSB quote as it falls in the KJV. Same ids, speakers and nesting. */
export type CarriedQuote = {
  id: string;
  /** Where the words start: a verse and a UTF-16 offset into its KJV text. */
  from: VerseAt;
  /** Just past the last word (offset into the KJV text of `to[0]`). */
  to: VerseAt;
  /** The KJV words spanned, to read and to check the offsets against. */
  text: string;
  who?: string;
  label?: string;
  within?: string;
  /** A boundary inside a verse that the words did not settle clearly. */
  unsure?: true;
};

export type CarriedFile = {
  book: string;
  chapter: number;
  /** Carried from content/speech/<book>/<chapter>.json, which is the source. */
  quotes: CarriedQuote[];
};

type Verse = { v: number; text?: string; omitted?: boolean };

// ---------- Words ----------

/** Old and irregular forms folded together, so the two wordings meet. */
const FOLD: Record<string, string> = {
  thou: "you",
  thee: "you",
  ye: "you",
  yourselves: "you",
  thyself: "you",
  yourself: "you",
  thy: "your",
  thine: "your",
  yours: "your",
  hath: "have",
  has: "have",
  had: "have",
  hast: "have",
  hadst: "have",
  doth: "do",
  does: "do",
  did: "do",
  didst: "do",
  dost: "do",
  saith: "say",
  said: "say",
  says: "say",
  sayest: "say",
  saying: "say",
  spake: "speak",
  spoke: "speak",
  spoken: "speak",
  unto: "to",
  shalt: "shall",
  wilt: "will",
  art: "be",
  is: "be",
  are: "be",
  am: "be",
  was: "be",
  were: "be",
  been: "be",
  wast: "be",
  canst: "can",
  couldest: "could",
  shouldest: "should",
  wouldest: "would",
  mayest: "may",
  knew: "know",
  known: "know",
  came: "come",
  went: "go",
  gone: "go",
  gave: "give",
  given: "give",
  took: "take",
  taken: "take",
  made: "make",
  saw: "see",
  seen: "see",
  brought: "bring",
  sent: "send",
  told: "tell",
  heard: "hear",
  verily: "truly",
  men: "man",
  children: "child",
  sons: "son",
  brethren: "brother",
  brothers: "brother",
  people: "people",
  slew: "kill",
  slain: "kill",
  killed: "kill",
  spoil: "plunder",
  begat: "father",
  lo: "behold",
  whither: "where",
  whence: "where",
  wherefore: "why",
  midst: "middle",
};

/** Small words: they count, but little. */
const LIGHT = new Set(
  (
    "the a an and of to in on at for by with from that which who whom it its " +
    "be have do not no nor but or as so this these those there then all shall " +
    "will upon he him his she her they them their i me my we us our you your " +
    "what when if also into out up even now"
  ).split(" "),
);

/** A word reduced to a rough stem, the same way for both translations. */
export function stem(word: string): string {
  let w = word.toLowerCase().replace(/[’']s?$/, "");
  w = FOLD[w] ?? w;
  if (LIGHT.has(w)) return w;
  if (w.length > 5 && /(?:eth|est)$/.test(w)) w = w.slice(0, -3);
  else if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith("es")) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss"))
    w = w.slice(0, -1);
  return FOLD[w] ?? w;
}

const words = (s: string) =>
  (s.match(/[A-Za-z]+(?:[’'][A-Za-z]+)?/g) ?? []).map(stem);
const weight = (w: string) => (LIGHT.has(w) ? 0.25 : 1);

// ---------- Speech brought in ----------

const VERB =
  "said|saith|say|saying|sayest|answered|answering|answereth|answer|spake|speak|spoken|speaketh|speaking|cried|crieth|crying|cry|commanded|commandeth|commanding|charged|sware|swear|sworn|told|asked|asking|prayed|prayeth|praying|sang|sung|vowed|declared|proclaimed|proclaim|shouted|replied|besought|beseeching|testified|lamented|mocked|questioned|enquired|inquired|demanded|wrote|written|preached|preaching|taught|teaching|rebuked|warned|confessed|exhorted|murmured";

const INTRO = new RegExp(`\\b(?:${VERB})\\b([^,;:.?!]*)[,:;]$`, "i");
/** "I say unto you," inside a speech is the speaker's own words, not a
 * narrator bringing speech in (unless we're looking for a quote in a quote). */
const SELF = new RegExp(
  `\\b(?:I|we|thou|ye|you)\\s+(?:(?:also|now|not|will|shall|would|should|may|might|must|can|do)\\s+){0,2}(?:say|speak|tell|command|charge|beseech|declare|testify|pray|cry|call|ask|answer|swear|proclaim|exhort|warn|write)\\b`,
  "i",
);
const ORDERS =
  /^(?:(?:O\s+)?Thus\s+(?:saith|says|said|spake)\b|(?:Speak|Say|Tell|Cry|Call|Command|Ask|Answer|Proclaim|Declare|Pray|Write|Preach|Teach|Swear|Charge|Warn)\b)/;
const ASKS = new RegExp(
  `\\b(?:hath|hast|have|has|did|didst|doth|dost)\\s+\\w+\\s+(?:${VERB})\\b`,
  "i",
);
const PASSIVE = new RegExp(
  `\\b(?:be|is|was|are|were|been|being|art|wast)\\s+(?:${VERB})\\b`,
  "i",
);

/**
 * Whether a run of KJV words brings speech in: it ends in a comma or colon
 * just after a speech verb and a few words naming who is spoken to ("And
 * Jesus answered and said unto him,", "saying,", "Thus saith the LORD,").
 * `self`: a first- or second-person speaker counts too (inside a quote,
 * "I said," brings in a quote within it).
 */
export function bringsSpeech(run: string, self = false): boolean {
  const m = INTRO.exec(run.trim());
  if (!m) return false;
  if (m[1].trim().split(/\s+/).filter(Boolean).length > 7) return false;
  if (!self && SELF.test(run)) return false;
  // "shall be called Cephas," names; it doesn't speak
  if (PASSIVE.test(run)) return false;
  if (!self) {
    // "Yea, hath God said," asks: it is part of what is said
    if (ASKS.test(run)) return false;
    // "Speak unto the children of Israel," tells someone to speak, and
    // "Thus saith the LORD," is a messenger's opening: both are spoken
    if (ORDERS.test(run.trim())) return false;
  }
  return true;
}

/** A run that opens a new sentence about someone: "And they came near." */
const TELLS =
  /^(?:And|Then|So|But|Now) (?:he|she|they|it|there|the|his|her|their|when|as|(?!I\b|Thou\b|Ye\b)[A-Z][a-z]+)\b/;

// ---------- Runs ----------

/** A KJV window cut at its punctuation: [start, end) runs, words only. */
export function runsOf(
  text: string,
  a: number,
  b: number,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let start = a;
  // after a stop or a closing bracket; before an opening bracket
  const cut = /[,;:.?!)](?=\s)|\s(?=\()/g;
  cut.lastIndex = a;
  for (let m = cut.exec(text); m && m.index < b; m = cut.exec(text)) {
    const end = /\s/.test(m[0]) ? m.index : m.index + 1;
    if (end <= start) continue;
    if (end >= b) break;
    out.push([start, end]);
    start = end;
  }
  out.push([start, b]);
  // trim the spaces between runs
  return out
    .map(([s, e]): [number, number] => {
      while (s < e && /\s/.test(text[s])) s++;
      while (e > s && /\s/.test(text[e - 1])) e--;
      return [s, e];
    })
    .filter(([s, e]) => e > s);
}

// ---------- Placing quotes in a window ----------

/** One BSB quote's words in this verse, to be placed in the KJV window. */
export type Piece = {
  /** BSB words of the quote in this verse. */
  text: string;
  /** The quote carries on from the verse before / into the next. */
  before?: boolean;
  after?: boolean;
  /** The BSB piece opens / closes its window (without carrying over). */
  atStart?: boolean;
  atEnd?: boolean;
  /** Same speaker as the piece before it, so the cut between them is harmless. */
  sameAsPrev?: boolean;
};

export type Placed = { start: number; end: number; unsure: boolean };

const SWITCH = 0.3;
const MARGIN = 1;
/** KJV words for each BSB word, about, and how much a quote's length counts. */
const RATIO = 1.1;
const LENGTH = 2;

/**
 * Places each piece (in BSB order) in the KJV text window [a, b): each gets
 * one run of whole KJV runs, in order; what's left is narration, whose BSB
 * words are `narration`. Returns null if the window has no words.
 */
export function placePieces(
  text: string,
  a: number,
  b: number,
  pieces: readonly Piece[],
  narration: string,
  self = false,
): Placed[] | null {
  const runs = runsOf(text, a, b);
  const R = runs.length;
  const K = pieces.length;
  if (!R || !K) return null;
  // label 0 is narration, k is piece k-1
  const bags = [narration, ...pieces.map((p) => p.text)].map(
    (t) => new Set(words(t)),
  );
  const content = (k: number) =>
    [...bags[k]].reduce((s, w) => s + weight(w), 0);
  const runText = runs.map(([s, e]) => text.slice(s, e));
  const intro = runText.map((t) => bringsSpeech(t, self));
  // score[r][k]: the words of run r shared with label k
  const score = runText.map((t, r) => {
    const row = new Array(K + 1).fill(0);
    for (const w of words(t)) {
      const has = bags.flatMap((bag, k) => (bag.has(w) ? [k] : []));
      for (const k of has) row[k] += weight(w) / has.length;
    }
    // an aside in brackets is the narrator's
    if (t.startsWith("(")) row[0] += 1;
    // a new sentence about someone, after a stop, is likely the narrator's
    if (TELLS.test(t) && (r === 0 || /[.?!:]$/.test(runText[r - 1])))
      row[0] += 1;
    if (intro[r]) {
      row[0] += 2;
      for (let k = 1; k <= K; k++) row[k] -= 1;
    }
    return row;
  });

  // A quote runs to about as many words in the KJV as in the BSB.
  const runWords = runText.map((t) => words(t).length);
  const bsbWords = pieces.map((p) => words(p.text).length);
  const fit = (k: number, n: number) =>
    LENGTH * Math.abs(Math.log((n + 2) / (RATIO * bsbWords[k - 1] + 2)));

  /**
   * The score of an assignment (a label per run, 0 for narration), or
   * -Infinity if not allowed: each piece once, in order, and a quote carried
   * over from the verse before (or into the next) fills the window's edge.
   * `prefix`: only the first runs are labelled yet.
   */
  const scoreOf = (lab: number[], prefix = false): number => {
    if (pieces[0].before && lab[0] !== 1) return -Infinity;
    let s = 0;
    let next = 1;
    let count = 0;
    for (let r = 0; r < lab.length; r++) {
      const k = lab[r];
      const prev = r ? lab[r - 1] : -1;
      if (k !== prev) {
        if (prev > 0) s -= fit(prev, count);
        count = 0;
        if (k > 0) {
          if (k !== next) return -Infinity;
          next++;
          // a quote starts just after its words are brought in
          if (r > 0 && prev === 0) s += intro[r - 1] ? 1.5 : -1;
          if (r === 0 && pieces[k - 1].atStart) s += 1;
        } else if (prev > 0 && /,$/.test(runText[r - 1])) {
          // a quote ends at a full stop, colon or question, rarely a comma
          s -= 0.5;
        }
        if (r > 0) s -= SWITCH;
      }
      s += score[r][k];
      count += runWords[r];
    }
    if (prefix) return s;
    if (next !== K + 1) return -Infinity;
    const end = lab[R - 1];
    if (end > 0) s -= fit(end, count);
    if (pieces[K - 1].after && end !== K) return -Infinity;
    if (end > 0 && pieces[end - 1].atEnd) s += 1;
    return s;
  };

  // Few runs and pieces: dynamic programming by run, keeping the best
  // labelling for each state (the current label, and the pieces placed).
  let best = new Map<string, number[]>([
    ["0:0:", [0]],
    ["1:1:0", [1]],
  ]);
  for (let r = 1; r < R; r++) {
    const step = new Map<string, { s: number; lab: number[] }>();
    for (const lab of best.values()) {
      const k = lab[r - 1];
      const done = Math.max(...lab);
      for (const n of new Set([k, 0, done + 1])) {
        if (n > K) continue;
        const next = [...lab, n];
        const s = scoreOf(next, true);
        if (s === -Infinity) continue;
        // a quote still open is told apart by where it started (its length)
        const key = `${n}:${Math.max(done, n)}:${n ? next.indexOf(n) : ""}`;
        const have = step.get(key);
        if (!have || s > have.s) step.set(key, { s, lab: next });
      }
    }
    best = new Map([...step].map(([key, { lab }]) => [key, lab]));
  }
  let top: number[] | undefined;
  let topS = -Infinity;
  for (const lab of best.values()) {
    const s = scoreOf(lab);
    if (s > topS) [top, topS] = [lab, s];
  }
  if (!top) {
    // no allowed cut (more pieces than runs): give each piece what it can
    top = runs.map((_, r) => Math.min(K, r + 1));
    topS = scoreOf(top);
  }
  const lab = top;

  // How sure each boundary is: the score lost by moving it one run either way.
  // The boundary sits before run r, between labels `left` and `right`.
  const margin = (r: number, left: number, right: number) => {
    let worst = Infinity;
    for (const [i, n] of [
      [r, left],
      [r - 1, right],
    ]) {
      if (i < 0 || i >= R) continue;
      const alt = [...lab];
      alt[i] = n;
      worst = Math.min(worst, topS - scoreOf(alt));
    }
    return worst;
  };

  return pieces.map((p, i) => {
    const k = i + 1;
    const first = lab.indexOf(k);
    const last = lab.lastIndexOf(k);
    if (first < 0) return { start: a, end: a, unsure: true };
    let unsure = false;
    if (first > 0) {
      const prev = lab[first - 1];
      const harmless = prev > 0 && p.sameAsPrev;
      if (!harmless && margin(first, prev, k) < MARGIN) unsure = true;
    }
    if (last < R - 1) {
      const nextLab = lab[last + 1];
      const harmless = nextLab > 0 && pieces[nextLab - 1].sameAsPrev;
      if (!harmless && margin(last + 1, k, nextLab) < MARGIN) unsure = true;
    }
    // narration in the BSB, but the KJV gave the window no other run
    if (R === 1 && !p.before && !p.after && content(0) >= 2) unsure = true;
    const start = runs[first][0];
    let end = runs[last][1];
    // not one word of the quote's in the KJV run it landed on: a guess
    const said = bags[k];
    const shared = words(text.slice(start, end)).some(
      (w) => !LIGHT.has(w) && said.has(w),
    );
    const broughtIn = first > 0 && intro[first - 1];
    if (!shared && !broughtIn && !p.before && !p.after) unsure = true;
    // a quote that stops before the narration drops its comma or colon
    if (last < R - 1) while (end > start && /[,;:]/.test(text[end - 1])) end--;
    // a word or two set apart in the BSB ("day", "Ammi") that the KJV prints
    // inside a longer run: just those words
    const exact =
      !p.before && !p.after ? findWords(text, start, end, p.text) : null;
    if (exact) return { ...exact, unsure };
    return { start, end, unsure };
  });
}

/**
 * A short BSB quote (one to three words) found word for word inside a
 * longer KJV run [a, b): its [start, end), or null.
 */
export function findWords(
  text: string,
  a: number,
  b: number,
  quote: string,
): { start: number; end: number } | null {
  const want = words(quote);
  if (!want.length || want.length > 3) return null;
  const found = [...text.slice(a, b).matchAll(/[A-Za-z]+(?:[’'][A-Za-z]+)?/g)];
  if (found.length <= want.length + 2) return null;
  for (let i = 0; i + want.length <= found.length; i++)
    if (want.every((w, j) => stem(found[i + j][0]) === w)) {
      const last = found[i + want.length - 1];
      return {
        start: a + found[i].index,
        end: a + last.index + last[0].length,
      };
    }
  return null;
}

// ---------- A chapter ----------

const hasWords = (s: string) => /[A-Za-z]/.test(s);
const edgeTrim = /^[\s“‘”’"'(]*|[\s“‘”’"')]*$/g;

/** Whether nothing but marks and spaces lies before (or after) [s, e) in t. */
const opens = (t: string, s: number, from = 0) => !hasWords(t.slice(from, s));
const closes = (t: string, e: number, to = t.length) =>
  !hasWords(t.slice(e, to));

/**
 * Carries a chapter's BSB quotes onto its KJV verses. Quotes within quotes
 * are placed inside where their outer quote landed.
 */
export function carryChapter(
  bsb: readonly Verse[],
  kjv: readonly Verse[],
  quotes: readonly TaggedQuote[],
  /** The KJV's psalm title, which the BSB prints inside verse 1. */
  title?: string,
): CarriedQuote[] {
  // a quote in the BSB's psalm title is in the KJV's title, not its verse 1
  const inTitle = (q: TaggedQuote) => {
    if (!title || q.from[0] !== 1) return false;
    const said = words(q.text).filter((w) => !LIGHT.has(w));
    const kjv1 = kjv.find((v) => v.v === 1)?.text ?? "";
    const hits = (t: string) => {
      const bag = new Set(words(t));
      return said.filter((w) => bag.has(w)).length;
    };
    return hits(title) > hits(kjv1);
  };
  quotes = quotes.filter((q) => !inTitle(q));
  const bsbText = new Map(
    bsb.map((v) => [v.v, v.omitted ? "" : (v.text ?? "")]),
  );
  const kjvText = new Map(
    kjv.map((v) => [v.v, v.omitted ? "" : (v.text ?? "")]),
  );
  const byId = new Map(quotes.map((q) => [q.id, q]));
  const depth = (q: TaggedQuote, seen = 0): number => {
    const up = q.within ? byId.get(q.within) : undefined;
    return up && up !== q && seen < 8 ? 1 + depth(up, seen + 1) : 0;
  };
  // the KJV range of each quote in each verse
  const placed = new Map<string, Map<number, Placed>>();
  const levels = Math.max(0, ...quotes.map((q) => depth(q)));
  for (let d = 0; d <= levels; d++) {
    const here = quotes.filter((q) => depth(q) === d);
    // group by outer quote and verse
    const groups = new Map<
      string,
      { v: number; outer?: string; qs: TaggedQuote[] }
    >();
    for (const q of here)
      for (let v = q.from[0]; v <= q.to[0]; v++) {
        if (!kjvText.has(v)) continue;
        const outer = d ? q.within : undefined;
        const key = `${outer ?? ""}@${v}`;
        const g = groups.get(key) ?? { v, outer, qs: [] };
        g.qs.push(q);
        groups.set(key, g);
      }
    for (const { v, outer, qs } of groups.values()) {
      const kt = kjvText.get(v)!;
      const bt = bsbText.get(v) ?? "";
      // the KJV window: the verse, or where the outer quote landed in it
      const win = outer
        ? placed.get(outer)?.get(v)
        : { start: 0, end: kt.length, unsure: false };
      if (!win || win.end <= win.start) continue;
      // the BSB context: the verse, or the outer quote's part of it
      const outerQ = outer ? byId.get(outer) : undefined;
      const cs = outerQ && outerQ.from[0] === v ? outerQ.from[1] : 0;
      const ce = outerQ && outerQ.to[0] === v ? outerQ.to[1] : bt.length;
      const pieces = qs
        .map((q) => {
          const s = q.from[0] === v ? q.from[1] : cs;
          const e = q.to[0] === v ? q.to[1] : ce;
          return { q, s, e, before: q.from[0] < v, after: q.to[0] > v };
        })
        .filter((p) => (p.before && p.after) || hasWords(bt.slice(p.s, p.e)))
        .sort((x, y) => x.s - y.s || y.e - x.e);
      if (!pieces.length) continue;
      const set = (id: string, at: Placed) => {
        const m = placed.get(id) ?? new Map<number, Placed>();
        m.set(v, at);
        placed.set(id, m);
      };
      // a verse wholly inside a quote: the whole window
      const whole = pieces.find((p) => p.before && p.after);
      if (whole) {
        set(whole.q.id, { start: win.start, end: win.end, unsure: false });
        continue;
      }
      let narration = "";
      let at = cs;
      for (const p of pieces) {
        if (p.s > at) narration += " " + bt.slice(at, p.s);
        at = Math.max(at, p.e);
      }
      narration += " " + bt.slice(at, ce);
      const out = placePieces(
        kt,
        win.start,
        win.end,
        pieces.map((p, i) => ({
          text: bt.slice(p.s, p.e).replace(edgeTrim, ""),
          before: p.before,
          after: p.after,
          atStart: !p.before && opens(bt, p.s, cs),
          atEnd: !p.after && closes(bt, p.e, ce),
          sameAsPrev:
            i > 0 &&
            (pieces[i - 1].q.who ?? pieces[i - 1].q.label) ===
              (p.q.who ?? p.q.label),
        })),
        narration,
        d > 0,
      );
      if (!out) continue;
      pieces.forEach((p, i) => {
        if (out[i].end > out[i].start) set(p.q.id, out[i]);
      });
    }
  }

  const out: CarriedQuote[] = [];
  for (const q of quotes) {
    const m = placed.get(q.id);
    if (!m?.size) continue;
    const vs = [...m.keys()].sort((x, y) => x - y);
    const first = m.get(vs[0])!;
    const last = m.get(vs[vs.length - 1])!;
    const text = vs
      .map((v) => {
        const r = m.get(v)!;
        return kjvText.get(v)!.slice(r.start, r.end);
      })
      .join(" ");
    out.push({
      id: q.id,
      from: [vs[0], first.start],
      to: [vs[vs.length - 1], last.end],
      text,
      ...(q.who && { who: q.who }),
      ...(q.label && { label: q.label }),
      ...(q.within && { within: q.within }),
      ...(vs.some((v) => m.get(v)!.unsure) && { unsure: true as const }),
    });
  }
  return out;
}
