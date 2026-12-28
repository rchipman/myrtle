/**
 * Style lint for original prose (docs/STYLE_GUIDE.md): paragraph length,
 * approximate reading level, and phrasings that overstate certainty.
 */
import { stripEmphasis } from "../emphasis";

export const MAX_PARAGRAPH_WORDS = 90;
export const MAX_GRADE = 10.5;

export const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));

/** Rough English syllable count (good enough for a reading-level estimate). */
export function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w
    .replace(/(?:[^laeiouy]es|[^laeiouy]ed|[^laeiouy]e)$/, "")
    .replace(/^y/, "");
  return Math.max(1, (trimmed.match(/[aeiouy]{1,2}/g) ?? []).length);
}

/** Flesch–Kincaid grade level of a passage. */
export function gradeLevel(text: string): number {
  const ws = words(text);
  if (ws.length < 30) return 0; // too short to judge
  const sentences = Math.max(
    1,
    (text.match(/[.!?]+(?=\s|$|["'”’)])/g) ?? []).length,
  );
  const syl = ws.reduce((a, w) => a + syllables(w), 0);
  return 0.39 * (ws.length / sentences) + 11.8 * (syl / ws.length) - 15.59;
}

export type StyleRule = {
  pattern: RegExp;
  message: string;
  level: "error" | "warning";
};

export const STYLE_RULES: StyleRule[] = [
  {
    pattern:
      /\b(undoubtedly|unquestionabl[ey]|indisputabl[ey]|beyond (?:any |all )?doubt|without (?:a |any )?doubt)\b/i,
    message: "overstates certainty; say who holds the view",
    level: "error",
  },
  {
    pattern: /\b(?:proves?|proved|proven) (?:that|the)\b/i,
    message:
      "'proves' overstates what evidence does; try 'supports' or 'suggests'",
    level: "error",
  },
  {
    pattern:
      /\b(?:all|most|many) scholars agree\b|\bscholars (?:all )?agree\b|\beveryone (?:knows|agrees)\b/i,
    message: "unhedged consensus; make it a 'consensus' claim with sources",
    level: "error",
  },
  {
    pattern: /\b(?:obviously|of course|clearly shows)\b/i,
    message: "talks down to the reader or overstates the case",
    level: "error",
  },
  {
    pattern: /\brap(?:e|ed|es|ing|ist)\b/i,
    message:
      "write 'forced himself on her' in a story, 'violated' in lists and oracles (STYLE_GUIDE, Hard passages)",
    level: "error",
  },
  {
    pattern: /\b(?:BCE|CE)\b/,
    message: "use BC/AD (see DECISIONS.md)",
    level: "error",
  },
  {
    pattern:
      /\b(?:myth|myths|mythical|legend|legendary|fable|fairy tale|hoax)\b/i,
    message:
      "loaded word for a faith claim; describe the text or attribute the view",
    level: "warning",
  },
  {
    pattern: /\b(?:in|by|around) \d{3,4} (?:BC|AD)\b|\bAD \d{2,4}\b/,
    message:
      "a date in prose; hedge it ('about…') or back it with a dated claim",
    level: "warning",
  },
];

export type StyleIssue = {
  message: string;
  level: "error" | "warning";
  excerpt?: string;
};

/** Lints a paragraph as the reader sees it: `**emphasis**` markers don't count. */
export function lintParagraph(marked: string): StyleIssue[] {
  const p = stripEmphasis(marked);
  const out: StyleIssue[] = [];
  const n = words(p).length;
  if (n > MAX_PARAGRAPH_WORDS)
    out.push({
      message: `paragraph is ${n} words (max ${MAX_PARAGRAPH_WORDS})`,
      level: "error",
    });
  for (const r of STYLE_RULES) {
    const m = p.match(r.pattern);
    if (m) out.push({ message: r.message, level: r.level, excerpt: m[0] });
  }
  // Quotation marks in our own prose must hold a real quote; flag long quoted runs.
  for (const q of p.matchAll(/[“"]([^”"]{60,})[”"]/g))
    out.push({
      message:
        "long quotation inside prose; use a Quote block so it is checked verbatim",
      level: "warning",
      excerpt: q[1].slice(0, 40) + "…",
    });
  return out;
}

export function lintProse(paragraphs: string[]): StyleIssue[] {
  const out = paragraphs.flatMap(lintParagraph);
  const g = gradeLevel(stripEmphasis(paragraphs.join(" ")));
  if (g > MAX_GRADE)
    out.push({
      message: `reading level ≈ grade ${g.toFixed(1)} (aim for 8–10)`,
      level: "warning",
    });
  return out;
}

/**
 * How many sentences a line runs to: a stop, any closing quote, then a
 * capital or the end; words left after the last stop count as one more. A
 * quoted "Hosanna!" mid-sentence before a capitalised name would count twice;
 * reword it.
 */
export function sentenceCount(text: string): number {
  const stops = text.match(/[.?!]["”'’]?(?=\s+["“]?[A-Z]|\s*$)/g)?.length ?? 0;
  return endsSentence(text) ? stops : stops + 1;
}

/** Whether a line stops where a sentence does, not part-way through one. */
export const endsSentence = (text: string) => /[.?!]["”'’]?\s*$/.test(text);
