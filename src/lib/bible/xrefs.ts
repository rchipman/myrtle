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
import { formatRef, parseRef } from "./reference";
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
