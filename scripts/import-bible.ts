/**
 * Imports the Bible texts from their official downloads (kept verbatim in
 * data/third-party/) into per-chapter JSON under data/bible/<translation>/.
 *
 *   BSB: data/third-party/bsb/bsb.txt                    (berean.bible, tab-separated)
 *        data/third-party/bsb/bsb_usfm.zip               (berean.bible USFM: words of Jesus only)
 *   KJV: data/third-party/kjv/eng-kjv2006_usfm.zip       (eBible.org USFM, 1769 text)
 *
 * Output (deterministic, committed; re-run with `npm run import:bible`):
 *   data/bible/<t>/index.json            source, checksum, verse counts per chapter
 *   data/bible/<t>/<OSIS>/<chapter>.json { translation, book, chapter, title?, headings?, verses: [{ v, text, omitted?, wj? }] }
 *
 * Verse text is kept verbatim apart from markup: USFM word/character markers are
 * unwrapped, footnotes dropped, and the KJV paragraph sign (¶) removed. KJV psalm
 * superscriptions (\d) become the chapter `title`; the BSB prints them inside verse 1,
 * so they stay there. Verses a translation omits (e.g. Matt 17:21 in the BSB) are kept
 * with `omitted: true` and empty text so verse numbering lines up across translations.
 *
 * Words of Jesus (BSB only): the plain text stays bsb.txt's. The BSB's own USFM
 * edition marks Jesus' words with \wj; we rebuild each verse's plain text from it,
 * and where that equals the bsb.txt verse exactly we keep the marked character
 * ranges as `wj: [[start, end], …]` (UTF-16 offsets into `text`, end exclusive).
 * Where the two differ, the verse gets no ranges and the import reports it.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BOOKS, type BookInfo } from "../src/lib/bible/books";

const ROOT = join(import.meta.dirname, "..");
const THIRD = join(ROOT, "data/third-party");
const OUT = join(ROOT, "data/bible");

/** `wj`: words-of-Jesus ranges, [start, end) offsets into `text` (BSB only). */
export type Verse = {
  v: number;
  text: string;
  omitted?: true;
  wj?: Array<[number, number]>;
};
export type Chapter = {
  translation: "BSB" | "KJV";
  book: string;
  chapter: number;
  title?: string;
  headings?: Array<{ before: number; text: string }>;
  verses: Verse[];
};

const sha256 = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");
const tidy = (s: string) => s.replace(/¶/g, "").replace(/\s+/g, " ").trim();

// ---------- BSB ----------

export function parseBsb(txt: string): Chapter[] {
  const byName = new Map(BOOKS.map((b) => [b.bsb, b]));
  const chapters = new Map<string, Chapter>();
  for (const line of txt.replace(/^﻿/, "").split(/\r?\n/)) {
    const m = line.match(/^(.+?) (\d+):(\d+)\t(.*)$/);
    if (!m) continue; // preamble and header rows
    const book = byName.get(m[1]);
    if (!book) throw new Error(`BSB: unknown book name "${m[1]}"`);
    const key = `${book.osis}.${m[2]}`;
    let ch = chapters.get(key);
    if (!ch)
      chapters.set(
        key,
        (ch = {
          translation: "BSB",
          book: book.osis,
          chapter: Number(m[2]),
          verses: [],
        }),
      );
    const text = tidy(m[4]);
    ch.verses.push(
      text
        ? { v: Number(m[3]), text }
        : { v: Number(m[3]), text: "", omitted: true },
    );
  }
  return [...chapters.values()];
}

// ---------- BSB words of Jesus (USFM) ----------

/** A verse rebuilt from the BSB USFM: its plain text and the \wj ranges in it. */
export type WjVerse = { text: string; wj: Array<[number, number]> };

/** USFM markers whose line holds no verse text (titles, headings, cross-reference lines). */
const BSB_SKIP = /^(id|h|toc\d|mt\d?|ms\d?|mr|s\d?|r|qa|rem|usfm)$/;
/** Paragraph and poetry markers: their text carries the current verse on. */
const BSB_FLOW = /^(p|m|b|d|q\d?|qr|pc|pmo|li\d?|lf|nb|mi|pi\d?)$/;
/** Character styles unwrapped to their text (translators' additions, divine name…). */
const CHAR_STYLES = /^(add|nd|tl|it|bk|qt|sc)$/;
/**
 * Inline tokens: a verse number, a closing marker (the space after it is text),
 * or an opening marker (the one space after it belongs to the marker).
 */
const TOKEN = /\\v (\d+) ?|\\\+?([a-z]+\d?)\*|\\\+?([a-z]+\d?) ?/g;

/**
 * Parses one book of the BSB USFM into verses keyed "chapter:verse", each with
 * its plain text (markup unwrapped, footnotes dropped, whitespace collapsed the
 * way `tidy` does) and the character ranges inside \wj … \wj*.
 */
export function parseBsbWj(usfm: string, osis: string): Map<string, WjVerse> {
  // Characters of each verse, each flagged as words of Jesus or not.
  const raw = new Map<string, Array<{ c: string; wj: boolean }>>();
  let chapter = 0;
  let current: Array<{ c: string; wj: boolean }> | undefined;
  let inWj = false;
  const push = (s: string) => {
    if (current) for (const c of s) current.push({ c, wj: inWj });
  };
  for (const rawLine of usfm.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const marker = line.match(/^\\([a-z]+\d?)(?:\s+|$)(.*)$/);
    if (!marker) {
      push(` ${line}`);
      continue;
    }
    const [, tag, rest] = marker;
    if (tag === "c") {
      chapter = Number(rest);
      current = undefined;
      continue;
    }
    if (BSB_SKIP.test(tag)) continue;
    if (tag !== "v" && !BSB_FLOW.test(tag))
      throw new Error(`BSB USFM ${osis}: unhandled marker \\${tag}`);
    push(" ");
    // Footnotes and cross references are dropped whole.
    const body = (tag === "v" ? line : rest)
      .replace(/\\f .*?\\f\*/g, "")
      .replace(/\\x .*?\\x\*/g, "");
    let at = 0;
    for (const m of body.matchAll(TOKEN)) {
      push(body.slice(at, m.index));
      at = m.index + m[0].length;
      const [, verse, closer, opener] = m;
      if (verse) {
        const key = `${chapter}:${verse}`;
        if (raw.has(key))
          throw new Error(`BSB USFM ${osis} ${key}: verse appears twice`);
        raw.set(key, (current = []));
        continue;
      }
      const name = closer ?? opener;
      if (name === "wj") inWj = !closer;
      else if (!CHAR_STYLES.test(name))
        throw new Error(`BSB USFM ${osis}: unhandled marker \\${name}`);
    }
    push(body.slice(at));
  }
  if (inWj) throw new Error(`BSB USFM ${osis}: \\wj left open`);

  const out = new Map<string, WjVerse>();
  for (const [key, chars] of raw) {
    // Collapse whitespace runs to one space and trim, as `tidy` does, keeping the flags.
    const kept: Array<{ c: string; wj: boolean }> = [];
    for (const ch of chars) {
      if (!/\s/.test(ch.c)) kept.push({ ...ch });
      else if (kept.length && kept.at(-1)!.c !== " ")
        kept.push({ c: " ", wj: ch.wj });
      else if (kept.length) kept.at(-1)!.wj &&= ch.wj;
    }
    if (kept.at(-1)?.c === " ") kept.pop();
    const text = kept.map((k) => k.c).join("");
    if (text.includes("\\"))
      throw new Error(`BSB USFM ${osis} ${key}: markup left in "${text}"`);
    // Runs of flagged characters, never starting or ending on a space.
    const wj: Array<[number, number]> = [];
    let start = -1;
    kept.forEach((k, i) => {
      const on = k.wj && k.c !== " ";
      if (on && start < 0) start = i;
      if (!k.wj && start >= 0) {
        let end = i;
        while (kept[end - 1].c === " ") end--;
        wj.push([start, end]);
        start = -1;
      }
    });
    if (start >= 0) wj.push([start, kept.length]);
    out.set(key, { text, wj });
  }
  return out;
}

/**
 * Adds `wj` ranges to the BSB chapters where the USFM verse text equals the
 * bsb.txt verse exactly, so the printed text is always bsb.txt's. Returns the
 * count of verses given ranges and the verses skipped because the texts differ.
 */
export function addWordsOfJesus(
  chapters: Chapter[],
  usfmBooks: Map<string, Map<string, WjVerse>>,
): { withWj: number; mismatched: string[] } {
  let withWj = 0;
  const mismatched: string[] = [];
  for (const ch of chapters) {
    const book = usfmBooks.get(ch.book);
    if (!book) throw new Error(`BSB USFM: no book ${ch.book}`);
    for (const v of ch.verses) {
      const u = book.get(`${ch.chapter}:${v.v}`);
      if (!u || u.wj.length === 0) continue;
      if (u.text !== v.text) {
        mismatched.push(`${ch.book} ${ch.chapter}:${v.v}`);
        continue;
      }
      v.wj = u.wj;
      withWj++;
    }
  }
  return { withWj, mismatched };
}

// ---------- BSB section headings (USFM) ----------

/**
 * The BSB's own section headings (\s1, and the few \s2 under them), keyed by
 * chapter, each placed before the verse that follows it. Where two stand
 * before one verse, the first (the larger) is kept. Cross-reference lines
 * (\r) and the Psalter's book divisions (\ms) are left out.
 */
export function parseBsbHeadings(
  usfm: string,
): Map<number, Array<{ before: number; text: string }>> {
  const out = new Map<number, Array<{ before: number; text: string }>>();
  let chapter = 0;
  let pending: string | undefined;
  for (const raw of usfm.split(/\r?\n/)) {
    const line = raw.trim();
    const c = line.match(/^\\c (\d+)/);
    if (c) chapter = Number(c[1]);
    const s = line.match(/^\\s[12] (.+)$/);
    if (s) pending ??= tidy(stripUsfm(s[1]));
    const v = line.match(/\\v (\d+)/);
    if (v && pending) {
      if (!out.has(chapter)) out.set(chapter, []);
      out.get(chapter)!.push({ before: Number(v[1]), text: pending });
      pending = undefined;
    }
  }
  return out;
}

/**
 * Gives each chapter the BSB's headings. KJV chapters borrow them too (the
 * verse numbers match), unless the KJV has its own (Psalm 119's letters).
 */
export function addHeadings(
  chapters: Chapter[],
  headings: Map<string, Map<number, Array<{ before: number; text: string }>>>,
): number {
  let n = 0;
  for (const ch of chapters) {
    if (ch.headings) continue;
    const own = headings.get(ch.book)?.get(ch.chapter);
    if (!own?.length) continue;
    const last = ch.verses.length;
    ch.headings = own.filter((h) => h.before <= last);
    n += ch.headings.length;
  }
  return n;
}

// ---------- KJV (USFM) ----------

/** Unwraps USFM character markup, leaving the printed words. */
export function stripUsfm(s: string): string {
  return s
    .replace(/\\f .*?\\f\*/g, "") // footnotes
    .replace(/\\x .*?\\x\*/g, "") // cross references
    .replace(/\\\+?w ([^|\\]*?)(?:\|[^\\]*)?\\\+?w\*/g, "$1") // \w word|strong="…"\w*
    .replace(/\\\+?(?:nd|add|wj|tl|it|bk|qt|sc) /g, "") // char-style openers (the space is part of the marker)
    .replace(/\\\+?(?:nd|add|wj|tl|it|bk|qt|sc)\*/g, "") // char-style closers
    .replace(/\\\+?[a-z]+\d?\*/g, ""); // any stray closing marker
}

export function parseUsfmBook(usfm: string, book: BookInfo): Chapter[] {
  const out: Chapter[] = [];
  let ch: Chapter | undefined;
  let verse: Verse | undefined;
  let pendingHeading: string | undefined;
  for (const raw of usfm.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const marker = line.match(/^\\([a-z]+\d?)\s*(.*)$/);
    if (!marker) {
      if (verse) verse.text += ` ${line}`;
      continue;
    }
    const [, tag, rest] = marker;
    if (tag === "c") {
      ch = {
        translation: "KJV",
        book: book.osis,
        chapter: Number(rest),
        verses: [],
      };
      out.push(ch);
      verse = undefined;
    } else if (tag === "v") {
      const m = rest.match(/^(\d+)\s*(.*)$/);
      if (!ch || !m)
        throw new Error(`KJV ${book.osis}: verse outside a chapter: ${line}`);
      verse = { v: Number(m[1]), text: m[2] };
      ch.verses.push(verse);
      if (pendingHeading)
        (ch.headings ??= []).push({ before: verse.v, text: pendingHeading });
      pendingHeading = undefined;
    } else if (tag === "d") {
      if (!ch) throw new Error(`KJV ${book.osis}: title outside a chapter`);
      ch.title = tidy(stripUsfm(rest));
    } else if (/^s\d?$/.test(tag)) {
      pendingHeading = tidy(stripUsfm(rest));
    } else if (/^(p|m|b|q\d?|pi\d?|li\d?|nb|pmo|mi)$/.test(tag)) {
      if (rest && verse) verse.text += ` ${rest}`; // paragraph/poetry markers carry the verse on
    } else if (/^(id|h|toc\d|mt\d?|ide|rem|usfm)$/.test(tag)) {
      // book-level metadata
    } else {
      throw new Error(`KJV ${book.osis}: unhandled USFM marker \\${tag}`);
    }
  }
  for (const c of out)
    for (const v of c.verses) {
      v.text = tidy(stripUsfm(v.text));
      if (v.text.includes("\\"))
        throw new Error(
          `KJV ${book.osis} ${c.chapter}:${v.v}: markup left in "${v.text}"`,
        );
      if (!v.text)
        throw new Error(`KJV ${book.osis} ${c.chapter}:${v.v}: empty verse`);
    }
  return out;
}

// ---------- write ----------

function write(
  translation: "bsb" | "kjv",
  chapters: Chapter[],
  source: Record<string, string | number>,
) {
  const dir = join(OUT, translation);
  rmSync(dir, { recursive: true, force: true });
  const counts: Record<string, number[]> = {};
  for (const b of BOOKS) {
    const own = chapters
      .filter((c) => c.book === b.osis)
      .sort((x, y) => x.chapter - y.chapter);
    if (own.length !== b.chapters)
      throw new Error(
        `${translation} ${b.osis}: ${own.length} chapters, expected ${b.chapters}`,
      );
    counts[b.osis] = own.map((c, i) => {
      if (c.chapter !== i + 1)
        throw new Error(`${translation} ${b.osis}: chapter ${i + 1} missing`);
      c.verses.forEach((v, j) => {
        if (v.v !== j + 1)
          throw new Error(
            `${translation} ${b.osis} ${c.chapter}: verse ${j + 1} missing (found ${v.v})`,
          );
      });
      mkdirSync(join(dir, b.osis), { recursive: true });
      // one verse per line keeps diffs readable
      const { verses, ...head } = c;
      const body = `{${JSON.stringify(head).slice(1, -1)},"verses":[\n${verses.map((v) => JSON.stringify(v)).join(",\n")}\n]}\n`;
      writeFileSync(join(dir, b.osis, `${c.chapter}.json`), body);
      return c.verses.length;
    });
  }
  const total = Object.values(counts)
    .flat()
    .reduce((a, n) => a + n, 0);
  writeFileSync(
    join(dir, "index.json"),
    `${JSON.stringify({ translation: translation.toUpperCase(), ...source, verses: total, chapters: counts }, null, 1)}\n`,
  );
  console.log(
    `${translation}: ${BOOKS.length} books, ${chapters.length} chapters, ${total} verses`,
  );
}

const zipNames = (zip: string) =>
  execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" }).split("\n");
const unzipText = (zip: string, name: string) =>
  execFileSync("unzip", ["-p", zip, name], {
    encoding: "utf8",
    maxBuffer: 64 << 20,
  });

function main() {
  const bsbBuf = readFileSync(join(THIRD, "bsb/bsb.txt"));
  const bsb = parseBsb(bsbBuf.toString("utf8"));
  const wjZip = join(THIRD, "bsb/bsb_usfm.zip");
  const wjNames = zipNames(wjZip);
  const wjBooks = new Map(
    BOOKS.map((b) => {
      const name = wjNames.find((n) => n === `${b.usfm}.usfm`);
      if (!name) throw new Error(`BSB USFM: no file for ${b.usfm}`);
      return [b.osis, parseBsbWj(unzipText(wjZip, name), b.osis)];
    }),
  );
  const headingBooks = new Map(
    BOOKS.map((b) => [
      b.osis,
      parseBsbHeadings(unzipText(wjZip, `${b.usfm}.usfm`)),
    ]),
  );
  console.log(`bsb: ${addHeadings(bsb, headingBooks)} section headings`);
  const { withWj, mismatched } = addWordsOfJesus(bsb, wjBooks);
  console.log(
    `bsb: words of Jesus marked in ${withWj} verses; ${mismatched.length} skipped (USFM text differs from bsb.txt)${mismatched.length ? `: ${mismatched.join(", ")}` : ""}`,
  );
  write("bsb", bsb, {
    source: "https://bereanbible.com/bsb.txt",
    file: "data/third-party/bsb/bsb.txt",
    sha256: sha256(bsbBuf),
    license: "Public domain (dedicated April 30, 2023)",
    wjSource: "https://bereanbible.com/bsb_usfm.zip",
    wjFile: "data/third-party/bsb/bsb_usfm.zip",
    wjSha256: sha256(readFileSync(wjZip)),
    wjVerses: withWj,
    wjSkipped: mismatched.length,
  });

  const zip = join(THIRD, "kjv/eng-kjv2006_usfm.zip");
  const zipBuf = readFileSync(zip);
  const names = zipNames(zip);
  const kjv = BOOKS.flatMap((b) => {
    const name = names.find((n) =>
      new RegExp(`^\\d\\d-${b.usfm}.*\\.usfm$`).test(n),
    );
    if (!name) throw new Error(`KJV: no USFM file for ${b.usfm}`);
    return parseUsfmBook(unzipText(zip, name), b);
  });
  console.log(
    `kjv: ${addHeadings(kjv, headingBooks)} section headings borrowed from the BSB`,
  );
  write("kjv", kjv, {
    source: "https://ebible.org/Scriptures/eng-kjv2006_usfm.zip",
    file: "data/third-party/kjv/eng-kjv2006_usfm.zip",
    sha256: sha256(zipBuf),
    license:
      "Public domain (outside the UK; Crown letters patent apply in the UK)",
  });
}

if (import.meta.filename === process.argv[1]) main();
