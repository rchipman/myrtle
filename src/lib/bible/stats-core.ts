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
  /** Words used here far more than in the rest of the Bible. */
  distinctive: Array<{ word: string; count: number; times: number }>;
  names: Array<{ name: string; count: number }>;
  phrases: Array<{ text: string; count: number }>;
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
  const distinctive = [...c.words]
    .filter(
      ([w, n]) =>
        n >= 4 && w.length > 2 && !STOP.has(w) && !names.has(w) && w !== "i",
    )
    .map(([word, count]) => {
      const r = everywhere(word) - count;
      const times = count / c.total / ((r + 0.5) / rest);
      return { word, count, times, score: count * Math.log(times) };
    })
    .filter((x) => x.times >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ word, count, times }) => ({
      word,
      count,
      times: Math.round(times),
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

/** Four-word phrases a text repeats, with no two sliding along each other. */
function topPhrases(c: Counts) {
  const phrases: BookStats["phrases"] = [];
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
