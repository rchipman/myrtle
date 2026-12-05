/**
 * Imports the Bible texts from their official downloads (kept verbatim in
 * data/third-party/) into per-chapter JSON under data/bible/<translation>/.
 *
 *   BSB: data/third-party/bsb/bsb.txt                    (berean.bible, tab-separated)
 *   KJV: data/third-party/kjv/eng-kjv2006_usfm.zip       (eBible.org USFM, 1769 text)
 *
 * Output (deterministic, committed; re-run with `npm run import:bible`):
 *   data/bible/<t>/index.json            source, checksum, verse counts per chapter
 *   data/bible/<t>/<OSIS>/<chapter>.json { translation, book, chapter, title?, headings?, verses: [{ v, text, omitted? }] }
 *
 * Verse text is kept verbatim apart from markup: USFM word/character markers are
 * unwrapped, footnotes dropped, and the KJV paragraph sign (¶) removed. KJV psalm
 * superscriptions (\d) become the chapter `title`; the BSB prints them inside verse 1,
 * so they stay there. Verses a translation omits (e.g. Matt 17:21 in the BSB) are kept
 * with `omitted: true` and empty text so verse numbering lines up across translations.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BOOKS, type BookInfo } from "../src/lib/bible/books";

const ROOT = join(import.meta.dirname, "..");
const THIRD = join(ROOT, "data/third-party");
const OUT = join(ROOT, "data/bible");

export type Verse = { v: number; text: string; omitted?: true };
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
  source: Record<string, string>,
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

function main() {
  const bsbBuf = readFileSync(join(THIRD, "bsb/bsb.txt"));
  write("bsb", parseBsb(bsbBuf.toString("utf8")), {
    source: "https://bereanbible.com/bsb.txt",
    file: "data/third-party/bsb/bsb.txt",
    sha256: sha256(bsbBuf),
    license: "Public domain (dedicated April 30, 2023)",
  });

  const zip = join(THIRD, "kjv/eng-kjv2006_usfm.zip");
  const zipBuf = readFileSync(zip);
  const names = execFileSync("unzip", ["-Z1", zip], { encoding: "utf8" }).split(
    "\n",
  );
  const kjv = BOOKS.flatMap((b) => {
    const name = names.find((n) =>
      new RegExp(`^\\d\\d-${b.usfm}.*\\.usfm$`).test(n),
    );
    if (!name) throw new Error(`KJV: no USFM file for ${b.usfm}`);
    return parseUsfmBook(
      execFileSync("unzip", ["-p", zip, name], {
        encoding: "utf8",
        maxBuffer: 64 << 20,
      }),
      b,
    );
  });
  write("kjv", kjv, {
    source: "https://ebible.org/Scriptures/eng-kjv2006_usfm.zip",
    file: "data/third-party/kjv/eng-kjv2006_usfm.zip",
    sha256: sha256(zipBuf),
    license:
      "Public domain (outside the UK; Crown letters patent apply in the UK)",
  });
}

if (import.meta.filename === process.argv[1]) main();
