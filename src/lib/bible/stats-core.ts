/**
 * Counting the text (stats.ts reads it; this is pure so it is unit-tested).
 * Words are runs of letters and apostrophes, with a trailing "'s" dropped.
 */
import type { ChapterData } from "./text-core";
import {
  ACTS,
  readingGrade,
  syllables,
  toneScore,
  verseActs,
  type Act,
} from "./tone-core";

export type Counts = {
  chapters: Array<{ n: number; words: number; verses: number }>;
  total: number;
  verses: number;
  /** Lowercased word → times. */
  words: Map<string, number>;
  /** Lowercased word → times written with a capital away from a sentence's start. */
  caps: Map<string, number>;
  /** Lowercased word → times away from a sentence's start. */
  mid: Map<string, number>;
  /** Four-word phrases (lowercased) → times, and how each was first written. */
  phrases: Map<string, number>;
  shown: Map<string, string>;
  divine: { lord: number; god: number; lordGod: number; lordTitle: number };
  chars: number;
  wjChars: number;
  /** Verses by tone (tone-core's word list), and per chapter. */
  tone: Tone3;
  chapterTone: Array<{ n: number } & Tone3>;
  /** The verse leaning furthest each way: "3:16", its margin and text. */
  warmest?: Leaning;
  hardest?: Leaning;
  /** Verses that ask a question; sentences and syllables for a reading grade. */
  questions: number;
  sentences: number;
  syllables: number;
  /** Verses that command, promise, warn, bless, woe or prophesy. */
  acts: Record<Act, number>;
  /** Each verse's words as written ("" where a number broke them), so a
   * chosen word or phrase can be found again: which chapters, which verse first. */
  texts: Array<{ ch: number; v: number; raw: string[]; text: string }>;
};

export type Acts = Record<Act, number>;
const noActs = (): Acts => Object.fromEntries(ACTS.map((a) => [a, 0])) as Acts;

export type Tone3 = { warm: number; neutral: number; hard: number };
export type Leaning = { ref: string; by: number; text: string };

/** Small words left out of the word lists (never out of the counts). */
export const STOP = new Set(
  (
    "a about after again against all also am among an and any are as at away " +
    "be because been before being both but by came can come could did do " +
    "does down each even every for from go had has have he her here him his " +
    "how i if in into is it its just let like made make many may me more much " +
    "my no not now o of on one or our out over own said say says shall she " +
    "should so such than that the their them then there these they this " +
    "those through to toward until up upon us very was we went were what " +
    "when where which who whom why will with would yet you your yours " +
    "god lord lord's"
  ).split(" "),
);

const WORD = /[A-Za-z]+(?:['’][A-Za-z]+)*|\d[\d,]*/g;

export function countText(chapters: readonly ChapterData[]): Counts {
  const c: Counts = {
    chapters: [],
    total: 0,
    verses: 0,
    words: new Map(),
    caps: new Map(),
    mid: new Map(),
    phrases: new Map(),
    shown: new Map(),
    divine: { lord: 0, god: 0, lordGod: 0, lordTitle: 0 },
    chars: 0,
    wjChars: 0,
    tone: { warm: 0, neutral: 0, hard: 0 },
    chapterTone: [],
    questions: 0,
    sentences: 0,
    syllables: 0,
    acts: noActs(),
    texts: [],
  };
  const add = (m: Map<string, number>, k: string) =>
    m.set(k, (m.get(k) ?? 0) + 1);
  for (const ch of chapters) {
    let words = 0;
    let verses = 0;
    const tone: Tone3 = { warm: 0, neutral: 0, hard: 0 };
    for (const v of ch.verses) {
      if (v.omitted || !v.text) continue;
      verses++;
      const { warm, hard } = toneScore(v.text);
      const side = warm > hard ? "warm" : hard > warm ? "hard" : "neutral";
      tone[side]++;
      c.tone[side]++;
      const lean = { ref: `${ch.chapter}:${v.v}`, text: v.text };
      if (warm - hard > (c.warmest?.by ?? 0))
        c.warmest = { ...lean, by: warm - hard };
      if (hard - warm > (c.hardest?.by ?? 0))
        c.hardest = { ...lean, by: hard - warm };
      if (v.text.includes("?")) c.questions++;
      for (const a of verseActs(v.text)) c.acts[a]++;
      c.sentences += (v.text.match(/[.?!]+(?=[\s”’"')]|$)/g) ?? []).length;
      c.chars += v.text.length;
      for (const [a, b] of v.wj ?? []) c.wjChars += b - a;
      // a number is not a word, but no phrase runs across one
      const raw: string[] = [];
      for (const m of v.text.matchAll(WORD)) {
        if (/^\d/.test(m[0])) {
          raw.push("");
          continue;
        }
        const w = m[0].replace(/['’]s$/, "").replace(/’/g, "'");
        const lower = w.toLowerCase();
        const before = v.text.slice(0, m.index).trimEnd();
        const start = before === "" || /[.?!:“‘"(]$/.test(before);
        add(c.words, lower);
        c.syllables += syllables(w);
        if (!start) {
          add(c.mid, lower);
          if (/^[A-Z]/.test(w)) add(c.caps, lower);
        }
        if (w === "LORD") c.divine.lord++;
        else if (w === "GOD") c.divine.lordGod++;
        else if (w === "God") c.divine.god++;
        else if (w === "Lord") c.divine.lordTitle++;
        raw.push(w);
      }
      words += raw.filter(Boolean).length;
      c.texts.push({ ch: ch.chapter, v: v.v, raw, text: v.text });
      for (let i = 0; i + 4 <= raw.length; i++) {
        if (raw.slice(i, i + 4).includes("")) continue;
        const key = raw
          .slice(i, i + 4)
          .join(" ")
          .toLowerCase();
        add(c.phrases, key);
        if (!c.shown.has(key)) c.shown.set(key, raw.slice(i, i + 4).join(" "));
      }
    }
    c.chapters.push({ n: ch.chapter, words, verses });
    c.chapterTone.push({ n: ch.chapter, ...tone });
    c.total += words;
    c.verses += verses;
  }
  // "Lord GOD" is one name: its "Lord" is not the title
  c.divine.lordTitle -= c.divine.lordGod;
  return c;
}

export type BookStats = {
  words: number;
  verses: number;
  chapters: Array<{ n: number; words: number }>;
  /** 1 is the longest of the 66 books, by words. */
  rank: number;
  avgVerse: number;
  bibleAvgVerse: number;
  /** The whole Bible's verses that do each act, to set the book against. */
  bibleActs: Acts;
  bibleVerses: number;
  longest: { n: number; words: number };
  shortest: { n: number; words: number };
  /** Words used here far more than in the rest of the Bible, a word and its
   * plural as one ("brother, brothers"), with its count in each chapter. */
  distinctive: Array<{
    word: string;
    count: number;
    times: number;
    perChapter: number[];
  }>;
  names: Array<{ name: string; count: number }>;
  phrases: Phrase[];
  divine: Counts["divine"];
  /** The share of the book's letters that are words of Jesus (BSB markup). */
  jesusShare?: number;
} & Reading;

/** Tone, questions and reading level: heuristics, and the page says so. */
export type Reading = {
  tone: Tone3;
  chapterTone: Counts["chapterTone"];
  warmest?: Leaning;
  hardest?: Leaning;
  questions: number;
  /** Flesch–Kincaid grade, rounded to a tenth. */
  grade: number;
  /** Different words used. */
  vocabulary: number;
  acts: Acts;
};

const reading = (c: Counts): Reading => ({
  tone: c.tone,
  chapterTone: c.chapterTone,
  warmest: c.warmest,
  hardest: c.hardest,
  questions: c.questions,
  grade:
    Math.round(
      readingGrade(c.total, Math.max(1, c.sentences), c.syllables) * 10,
    ) / 10,
  vocabulary: c.words.size,
  acts: c.acts,
});

/** Whether a word is a name: capitalized nearly every time it is mid-sentence. */
function nameWords(all: Iterable<Counts>) {
  const caps = new Map<string, number>();
  const mid = new Map<string, number>();
  for (const c of all) {
    for (const [k, n] of c.caps) caps.set(k, (caps.get(k) ?? 0) + n);
    for (const [k, n] of c.mid) mid.set(k, (mid.get(k) ?? 0) + n);
  }
  const names = new Set<string>();
  for (const [k, n] of mid)
    if (n >= 2 && (caps.get(k) ?? 0) / n >= 0.9 && k.length > 1) names.add(k);
  return names;
}

/** Capitalized every time, but not a person or a place. */
const NOT_NAMES = new Set(
  "selah psalm hallelujah hosts amen sabbath most high almighty".split(" "),
);

let namesCache: { of: Map<string, Counts>; names: Set<string> } | undefined;

export function bookStats(
  osis: string,
  bible: Map<string, Counts>,
): BookStats | undefined {
  const c = bible.get(osis);
  if (!c || !c.total) return undefined;
  if (namesCache?.of !== bible)
    namesCache = { of: bible, names: nameWords(bible.values()) };
  const names = namesCache.names;
  const all = [...bible.values()];
  const bibleWords = all.reduce((n, x) => n + x.total, 0);
  const bibleVerses = all.reduce((n, x) => n + x.verses, 0);
  const everywhere = (w: string) =>
    all.reduce((n, x) => n + (x.words.get(w) ?? 0), 0);

  const rest = bibleWords - c.total;
  const distinctive = [...wordFamilies(c)]
    .filter(
      ([w, { count }]) =>
        count >= 4 &&
        w.length > 2 &&
        !STOP.has(w) &&
        !names.has(w) &&
        w !== "i",
    )
    .map(([head, { forms, count }]) => {
      const r = forms.reduce((n, f) => n + everywhere(f), 0) - count;
      const times = count / c.total / ((r + 0.5) / rest);
      return { head, forms, count, times, score: count * Math.log(times) };
    })
    .filter((x) => x.times >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    /* the eight that matter most, then by how much more often (Rob, 2026-12-13) */
    .sort((a, b) => b.times - a.times)
    .map(({ forms, count, times }) => ({
      word: forms.join(", "),
      count,
      times: Math.round(times),
      perChapter: perChapter(c, (raw, i) =>
        forms.includes(raw[i].toLowerCase()) ? 1 : 0,
      ),
    }));

  const nameList = topNames(c, names);
  const phrases = topPhrases(c);

  const sized = c.chapters.filter((x) => x.words > 0);
  const longest = sized.reduce((a, b) => (b.words > a.words ? b : a));
  const shortest = sized.reduce((a, b) => (b.words < a.words ? b : a));
  const rank = 1 + all.filter((x) => x.total > c.total).length;

  return {
    words: c.total,
    verses: c.verses,
    chapters: c.chapters.map(({ n, words }) => ({ n, words })),
    rank,
    avgVerse: c.total / c.verses,
    bibleAvgVerse: bibleWords / bibleVerses,
    bibleActs: Object.fromEntries(
      ACTS.map((a) => [a, all.reduce((t, x) => t + x.acts[a], 0)]),
    ) as Acts,
    bibleVerses,
    longest: { n: longest.n, words: longest.words },
    shortest: { n: shortest.n, words: shortest.words },
    distinctive,
    names: nameList,
    phrases,
    divine: c.divine,
    jesusShare: c.wjChars ? c.wjChars / c.chars : undefined,
    ...reading(c),
  };
}

/** The names a text uses most, as it writes them. */
function topNames(c: Counts, names: Set<string>) {
  return [...c.words]
    .filter(
      ([w]) => names.has(w) && !STOP.has(w) && !NOT_NAMES.has(w) && w !== "i",
    )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w, count]) => ({ name: shownName(w, c), count }));
}

/** A phrase a text repeats, grown to its whole refrain where it has one. */
export type Phrase = {
  text: string;
  count: number;
  /** Times in each chapter, and the first verse it comes in. */
  perChapter?: number[];
  first?: { ch: number; v: number; snippet: string };
};

/** A word and its plural counted as one: "brothers" joins "brother". */
function wordFamilies(c: Counts) {
  const fam = new Map<string, { forms: string[]; count: number }>();
  const headOf = (w: string) => {
    for (const [cut, put] of [
      ["ies", "y"],
      ["es", ""],
      ["s", ""],
    ] as const)
      if (w.endsWith(cut) && w.length > cut.length + 2) {
        const stem = w.slice(0, -cut.length) + put;
        if (stem !== w && c.words.has(stem)) return stem;
      }
    return w;
  };
  for (const [w, n] of [...c.words].sort((a, b) => b[1] - a[1])) {
    const head = headOf(w);
    const f = fam.get(head) ?? { forms: [], count: 0 };
    f.forms.push(w);
    f.count += n;
    fam.set(head, f);
  }
  return fam;
}

/** Times something comes in each chapter, in chapter order. */
function perChapter(
  c: Counts,
  at: (raw: string[], i: number) => number,
): number[] {
  const idx = new Map(c.chapters.map((x, i) => [x.n, i]));
  const out = c.chapters.map(() => 0);
  for (const t of c.texts)
    for (let i = 0; i < t.raw.length; i++)
      if (t.raw[i]) out[idx.get(t.ch)!] += at(t.raw, i);
  return out;
}

/** "became" and "become" are one refrain: a long word by its first letters. */
const loose = (ws: string[]) =>
  ws.map((w) => (w.length > 4 ? w.slice(0, 3) : w)).join(" ");

/**
 * Phrases a text repeats. Four words the same each time find them; each
 * then grows a word at a time while nearly every time it comes the same
 * word follows (or goes before), so a refrain is shown whole, and two that
 * differ only in a verb's tense count as one (Rob, 2026-12-13).
 */
function topPhrases(c: Counts): Phrase[] {
  if (!c.texts.length) return fourWords(c);
  type Hit = { t: number; i: number };
  type Pick = { ws: string[]; hits: Hit[]; key: string };
  const lower = c.texts.map((t) => t.raw.map((w) => w.toLowerCase()));
  const hitsOf = (ws: string[]): Hit[] => {
    const out: Hit[] = [];
    lower.forEach((raw, t) => {
      for (let i = 0; i + ws.length <= raw.length; i++)
        if (ws.every((w, k) => raw[i + k] === w)) out.push({ t, i });
    });
    return out;
  };
  const picks: Pick[] = [];
  const candidates = [...c.phrases]
    .filter(([, n]) => n >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 60);
  for (const [key] of candidates) {
    let ws = key.split(" ");
    if (ws.every((w) => STOP.has(w))) continue;
    let hits = hitsOf(ws);
    // grow right, then left, while one word follows nearly every time
    for (const side of [1, -1] as const) {
      for (;;) {
        if (ws.length >= 10) break;
        const next = new Map<string, Hit[]>();
        for (const h of hits) {
          const w = lower[h.t][side > 0 ? h.i + ws.length : h.i - 1];
          if (!w) continue;
          next.set(w, [...(next.get(w) ?? []), h]);
        }
        const best = [...next].sort((a, b) => b[1].length - a[1].length)[0];
        if (!best || best[1].length < hits.length * 0.8 || best[1].length < 3)
          break;
        ws = side > 0 ? [...ws, best[0]] : [best[0], ...ws];
        hits = best[1].map((h) => (side > 0 ? h : { t: h.t, i: h.i - 1 }));
      }
    }
    // a refrain does not start or end on its "and"
    while (ws.length > 3 && ws[0] === "and") {
      ws = ws.slice(1);
      hits = hits.map((h) => ({ t: h.t, i: h.i + 1 }));
    }
    while (ws.length > 3 && ws[ws.length - 1] === "and") ws = ws.slice(0, -1);
    const k = loose(ws);
    const same = picks.find((p) => p.key === k);
    if (same) {
      // another tense of one already picked: its times join that one's
      const seen = new Set(same.hits.map((h) => `${h.t}:${h.i}`));
      same.hits.push(...hits.filter((h) => !seen.has(`${h.t}:${h.i}`)));
      continue;
    }
    // part of one already picked, or mostly the same words ("in the land
    // of", "the land of Canaan"): the list shows different refrains
    if (
      picks.some(
        (p) => p.key.includes(k) || k.includes(p.key) || shared(p.ws, ws),
      )
    )
      continue;
    // the same verses as one already picked: one refrain, read further on
    const verses = new Set(hits.map((h) => h.t));
    if (
      picks.some(
        (p) =>
          p.hits.filter((h) => verses.has(h.t)).length >= verses.size * 0.8,
      )
    )
      continue;
    if (picks.length < 5) picks.push({ ws, hits, key: k });
  }
  return picks
    .map((p) => {
      const first = p.hits.reduce((a, b) =>
        b.t < a.t || (b.t === a.t && b.i < a.i) ? b : a,
      );
      const t = c.texts[first.t];
      const text = t.raw.slice(first.i, first.i + p.ws.length).join(" ");
      const counted = new Map<number, number>();
      for (const h of p.hits)
        counted.set(c.texts[h.t].ch, (counted.get(c.texts[h.t].ch) ?? 0) + 1);
      return {
        text,
        count: p.hits.length,
        perChapter: c.chapters.map((x) => counted.get(x.n) ?? 0),
        first: {
          ch: t.ch,
          v: t.v,
          snippet: around(t.text, p.ws),
        },
      };
    })
    .sort((a, b) => b.count - a.count);
}

/** Two phrases sharing a run of three words that is most of the shorter. */
function shared(a: string[], b: string[]) {
  const short = Math.min(a.length, b.length);
  for (let n = short; n >= 3; n--) {
    if (n < short * 0.75) return false;
    for (let i = 0; i + n <= a.length; i++) {
      const run = a.slice(i, i + n).join(" ");
      for (let j = 0; j + n <= b.length; j++)
        if (b.slice(j, j + n).join(" ") === run) return true;
    }
  }
  return false;
}

/** The verse as written, cut to a few words either side of the phrase. */
function around(verse: string, ws: string[]) {
  const re = new RegExp(
    ws.map((w) => w.replace(/'/g, "['’]")).join("[^A-Za-z0-9'’]+"),
    "i",
  );
  const m = re.exec(verse);
  if (!m) return verse;
  const cut = (s: string, keep: number, end: boolean) => {
    const words = s.split(/(?<=\s)/);
    if (words.length <= keep) return s;
    return end
      ? words.slice(0, keep).join("").trimEnd() + "…"
      : "…" + words.slice(-keep).join("");
  };
  return (
    cut(verse.slice(0, m.index), 6, false) +
    m[0] +
    cut(verse.slice(m.index + m[0].length), 7, true)
  );
}

/** Four-word phrases a text repeats, with no two sliding along each other. */
function fourWords(c: Counts): Phrase[] {
  const phrases: Phrase[] = [];
  const picked: string[][] = [];
  for (const [key, count] of [...c.phrases].sort((a, b) => b[1] - a[1])) {
    if (count < 3 || phrases.length >= 5) break;
    const ws = key.split(" ");
    if (ws.filter((w) => !STOP.has(w)).length < 1) continue;
    // a phrase sliding along one already picked says the same thing
    const overlaps = picked.some(
      (p) =>
        p.slice(1).join(" ") === ws.slice(0, 3).join(" ") ||
        p.slice(0, 3).join(" ") === ws.slice(1).join(" ") ||
        p.join(" ") === key,
    );
    picked.push(ws);
    if (overlaps) continue;
    phrases.push({ text: c.shown.get(key) ?? key, count });
  }
  return phrases;
}

export type BibleStats = {
  words: number;
  verses: number;
  chapters: number;
  /** Each book's words, in Bible order. */
  books: Array<{
    osis: string;
    words: number;
    verses: number;
    tone: Tone3;
    acts: Acts;
  }>;
  avgVerse: number;
  longest: { osis: string; words: number };
  shortest: { osis: string; words: number };
  names: BookStats["names"];
  phrases: BookStats["phrases"];
  divine: Counts["divine"];
  jesusShare: number;
  /** The warmest and hardest verse, with their book. */
  warmestIn?: string;
  hardestIn?: string;
} & Reading;

/** The whole Bible by the numbers: every book's counts added together. */
export function bibleStats(bible: Map<string, Counts>): BibleStats {
  const whole: Counts = {
    chapters: [],
    total: 0,
    verses: 0,
    words: new Map(),
    caps: new Map(),
    mid: new Map(),
    phrases: new Map(),
    shown: new Map(),
    divine: { lord: 0, god: 0, lordGod: 0, lordTitle: 0 },
    chars: 0,
    wjChars: 0,
    tone: { warm: 0, neutral: 0, hard: 0 },
    chapterTone: [],
    questions: 0,
    sentences: 0,
    syllables: 0,
    acts: noActs(),
    texts: [],
  };
  let warmestIn: string | undefined;
  let hardestIn: string | undefined;
  const sum = (to: Map<string, number>, from: Map<string, number>) => {
    for (const [k, n] of from) to.set(k, (to.get(k) ?? 0) + n);
  };
  const books: BibleStats["books"] = [];
  for (const [osis, c] of bible) {
    books.push({
      osis,
      words: c.total,
      verses: c.verses,
      tone: c.tone,
      acts: c.acts,
    });
    for (const a of ACTS) whole.acts[a] += c.acts[a];
    for (const k of ["warm", "neutral", "hard"] as const)
      whole.tone[k] += c.tone[k];
    whole.questions += c.questions;
    whole.sentences += c.sentences;
    whole.syllables += c.syllables;
    if (c.warmest && c.warmest.by > (whole.warmest?.by ?? 0)) {
      whole.warmest = c.warmest;
      warmestIn = osis;
    }
    if (c.hardest && c.hardest.by > (whole.hardest?.by ?? 0)) {
      whole.hardest = c.hardest;
      hardestIn = osis;
    }
    whole.chapters.push(...c.chapters);
    whole.total += c.total;
    whole.verses += c.verses;
    whole.chars += c.chars;
    whole.wjChars += c.wjChars;
    sum(whole.words, c.words);
    sum(whole.phrases, c.phrases);
    for (const [k, v] of c.shown)
      if (!whole.shown.has(k)) whole.shown.set(k, v);
    for (const k of Object.keys(whole.divine) as Array<keyof Counts["divine"]>)
      whole.divine[k] += c.divine[k];
  }
  const sized = books.filter((b) => b.words > 0);
  const longest = sized.reduce((a, b) => (b.words > a.words ? b : a));
  const shortest = sized.reduce((a, b) => (b.words < a.words ? b : a));
  return {
    words: whole.total,
    verses: whole.verses,
    chapters: whole.chapters.length,
    books,
    avgVerse: whole.total / whole.verses,
    longest: { osis: longest.osis, words: longest.words },
    shortest: { osis: shortest.osis, words: shortest.words },
    names: topNames(whole, nameWords(bible.values())),
    phrases: topPhrases(whole),
    divine: whole.divine,
    jesusShare: whole.chars ? whole.wjChars / whole.chars : 0,
    ...reading(whole),
    chapterTone: [],
    warmestIn,
    hardestIn,
  };
}

/** A name as the text writes it ("abram" → "Abram"). */
function shownName(w: string, c: Counts) {
  for (const s of c.shown.values()) {
    const hit = s.split(" ").find((x) => x.toLowerCase() === w);
    if (hit && /^[A-Z]/.test(hit)) return hit;
  }
  return w[0].toUpperCase() + w.slice(1);
}
