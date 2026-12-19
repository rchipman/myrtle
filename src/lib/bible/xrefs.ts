/**
 * Cross-references for a chapter, from OpenBible.info's reader-voted list
 * (CC BY 4.0, imported by scripts/import-names.ts into data/xrefs/<book>.json
 * as { "chapter.verse": [[target, votes], …] }). The reader's panel shows the
 * strongest few that lead out of the chapter, each with the opening words of
 * the verse it points to.
 */
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { bibleHref } from "./bible-href";
import { expandRef, formatRef, parseRef } from "./reference";
import { getVerse } from "./text";

type BookXrefs = Record<string, Array<[string, number]>>;

export type CrossRef = {
  /** The verse of this chapter the link starts from. */
  from: number;
  /** "Matthew 7:7–11" */
  label: string;
  href: string;
  /** The first words of the verse it points to (BSB). */
  text: string;
};

const DIR = join(process.cwd(), "data/xrefs");
const cache = new Map<string, BookXrefs>();

function bookXrefs(osis: string): BookXrefs {
  let x = cache.get(osis);
  if (!x) {
    try {
      x = JSON.parse(readFileSync(join(DIR, `${osis}.json`), "utf8"));
    } catch {
      x = {};
    }
    cache.set(osis, x!);
  }
  return x!;
}

/** "Matt.7.7-Matt.7.11" → "Matt.7.7-7.11", which the reference parser reads. */
const toRef = (osis: string) =>
  osis.replace(/-([1-3]?[A-Za-z]+)\./, (_, b) =>
    osis.startsWith(`${b}.`) ? "-" : `-${b}.`,
  );

/** A verse's opening, cut at a word near `max` characters. */
export function opening(text: string, max = 110): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}

/**
 * The strongest cross-references leading out of a chapter, at most `limit`,
 * in the order of the verses they start from. At most `perVerse` start from
 * any one verse, so a famous verse doesn't crowd out the rest of the chapter.
 * Links back into the same chapter are left out, and a passage is listed once.
 */
export function chapterXrefs(
  osis: string,
  chapter: number,
  limit = 10,
  perVerse = 2,
): CrossRef[] {
  const all = bookXrefs(osis);
  const found: Array<{ from: number; target: string; votes: number }> = [];
  for (const [key, links] of Object.entries(all)) {
    const [c, v] = key.split(".").map(Number);
    if (c !== chapter) continue;
    for (const [target, votes] of links) found.push({ from: v, target, votes });
  }
  found.sort((a, b) => b.votes - a.votes || a.from - b.from);
  const seen = new Set<string>();
  const fromVerse = new Map<number, number>();
  const out: CrossRef[] = [];
  for (const f of found) {
    if (out.length >= limit) break;
    if (seen.has(f.target) || (fromVerse.get(f.from) ?? 0) >= perVerse)
      continue;
    const ref = parseRef(toRef(f.target));
    const start = ref?.ranges[0]?.start;
    if (!ref || !start) continue;
    if (start.book === osis && start.chapter === chapter) continue;
    const verse = getVerse("BSB", start);
    if (!verse?.text) continue;
    seen.add(f.target);
    fromVerse.set(f.from, (fromVerse.get(f.from) ?? 0) + 1);
    out.push({
      from: f.from,
      label: formatRef(ref),
      href: `${bibleHref(start.book, start.chapter)}#bsb-v${start.verse}`,
      text: opening(verse.text),
    });
  }
  return out.sort((a, b) => a.from - b.from || a.label.localeCompare(b.label));
}

export type EchoVerse = { chapter: number; verse: number; text: string };

export type EchoPassage = {
  /** "Romans 4:16–17" */
  label: string;
  href: string;
  votes: number;
  /** Every verse of the passage; a verse the BSB leaves out has empty text. */
  verses: EchoVerse[];
};

export type EchoRow = {
  /** The verse of `from` the links start from. */
  from: EchoVerse & { label: string; href: string };
  /** Its links into `to`, the most voted first. */
  links: EchoPassage[];
};

/** Every verse of a parsed passage, with its BSB text. */
const passageVerses = (ref: NonNullable<ReturnType<typeof parseRef>>) =>
  expandRef(ref).map((v) => {
    const got = getVerse("BSB", v);
    return {
      chapter: v.chapter,
      verse: v.verse,
      text: got && !got.omitted ? got.text : "",
    };
  });

/**
 * Each verse of book `from` that links into book `to`, in the order of
 * `from`, with all its links there (the pair's "echoes" page). Only `from`'s
 * own list is read, so the count matches the "Linked most" bars on its page.
 */
export function pairEchoes(from: string, to: string): EchoRow[] {
  const rows: EchoRow[] = [];
  for (const [key, links] of Object.entries(bookXrefs(from))) {
    const [chapter, verse] = key.split(".").map(Number);
    const found: EchoPassage[] = [];
    for (const [target, votes] of links) {
      if (target.split(".")[0] !== to) continue;
      const ref = parseRef(toRef(target));
      const start = ref?.ranges[0]?.start;
      if (!ref || !start) continue;
      found.push({
        label: formatRef(ref),
        href: `${bibleHref(start.book, start.chapter)}#bsb-v${start.verse}`,
        votes,
        verses: passageVerses(ref),
      });
    }
    if (found.length === 0) continue;
    found.sort((a, b) => b.votes - a.votes);
    const text = getVerse("BSB", { book: from, chapter, verse });
    rows.push({
      from: {
        chapter,
        verse,
        text: text && !text.omitted ? text.text : "",
        label: formatRef(`${from}.${chapter}.${verse}`),
        href: `${bibleHref(from, chapter)}#bsb-v${verse}`,
      },
      links: found,
    });
  }
  return rows.sort(
    (a, b) => a.from.chapter - b.from.chapter || a.from.verse - b.from.verse,
  );
}

/**
 * How many links book `from` makes into each other book, by osis: the counts
 * on the echoes page's book pickers (Rob, 2026-12-13), read from the same list
 * as pairEchoes so a picked pair always has what its number says.
 */
/**
 * A book pair's echoes page is listed for search, and indexed, only with at
 * least this many verses linked (r2-sitemap-echoes-sheets): 965 of the 2,381
 * pairs; the rest hold a verse or four and stay reachable but noindex.
 */
export const ECHO_PAIR_MIN = 5;

/** For each other book, how many verses of `from` link to it: the rows
 * its echoes pair page shows (pairEchoes). */
export function echoVerseCounts(from: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const links of Object.values(bookXrefs(from))) {
    const to = new Set(links.map(([target]) => target.split(".")[0]));
    to.delete(from);
    for (const b of to) out[b] = (out[b] ?? 0) + 1;
  }
  return out;
}

export function echoCounts(from: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const links of Object.values(bookXrefs(from)))
    for (const [target] of links) {
      const to = target.split(".")[0];
      if (to !== from) out[to] = (out[to] ?? 0) + 1;
    }
  return out;
}
