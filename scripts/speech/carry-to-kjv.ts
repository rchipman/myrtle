/**
 * Carries the BSB's tagged dialogue onto the KJV wording, so the KJV sets
 * speech as the BSB does (src/lib/speech-kjv.ts says how).
 *
 *   npm run speech:kjv                 every tagged chapter
 *   npm run speech:kjv -- genesis      one book (Myrtle id)
 *   npm run speech:kjv -- john --show  and print each boundary placed
 *
 * Reads content/speech/<book>/<chapter>.json and data/bible/{bsb,kjv}/;
 * writes content/speech-kjv/<book>/<chapter>.json (made, never hand-edited:
 * fix the BSB tags or the carrying, then run this again).
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { carryChapter, type CarriedFile } from "../../src/lib/speech-kjv";
import type { SpeechFile } from "../../src/lib/speech-tags";

type Chapter = {
  title?: string;
  verses: Array<{ v: number; text?: string; omitted?: boolean }>;
};

const ROOT = process.cwd();
const args = process.argv.slice(2);
const show = args.includes("--show");
const only = args.find((a) => !a.startsWith("--"));
const SRC = join(ROOT, "content/speech");
const OUT = join(ROOT, "content/speech-kjv");

const books = readdirSync(SRC).filter((b) => !only || b === only);
if (only && !books.length) {
  console.error(`No tagged speech for "${only}" in content/speech/.`);
  process.exit(1);
}

let chapters = 0;
let ranges = 0;
let unsure = 0;
let dropped = 0;
for (const book of books) {
  const osis = (
    JSON.parse(
      readFileSync(join(ROOT, "content/books", book, "book.json"), "utf8"),
    ) as { osis: string }
  ).osis;
  for (const f of readdirSync(join(SRC, book)).filter((f) =>
    /^\d+\.json$/.test(f),
  )) {
    const tags = JSON.parse(
      readFileSync(join(SRC, book, f), "utf8"),
    ) as SpeechFile;
    const read = (tr: string) =>
      JSON.parse(
        readFileSync(join(ROOT, "data/bible", tr, osis, f), "utf8"),
      ) as Chapter;
    const bsb = read("bsb");
    const kjv = read("kjv");
    const quotes = carryChapter(bsb.verses, kjv.verses, tags.quotes, kjv.title);
    const file: CarriedFile = {
      book,
      chapter: tags.chapter,
      quotes,
    };
    mkdirSync(join(OUT, book), { recursive: true });
    writeFileSync(join(OUT, book, f), JSON.stringify(file, null, 2) + "\n");
    chapters++;
    ranges += quotes.length;
    unsure += quotes.filter((q) => q.unsure).length;
    dropped += tags.quotes.length - quotes.length;
    if (show) {
      // each verse a quote starts or ends inside, with the KJV quotes marked
      const marks = new Map<number, Array<[number, string]>>();
      for (const q of quotes) {
        const add = (v: number, at: number, m: string) =>
          marks.set(v, [...(marks.get(v) ?? []), [at, m]]);
        add(q.from[0], q.from[1], `[${q.unsure ? "?" : ""}`);
        add(q.to[0], q.to[1], `]${q.who ?? q.label ?? ""}`);
      }
      for (const [v, list] of [...marks].sort((a, b) => a[0] - b[0])) {
        const k = kjv.verses.find((x) => x.v === v)?.text ?? "";
        let t = k;
        for (const [at, m] of [...list].sort((a, b) => b[0] - a[0]))
          t = t.slice(0, at) + m + t.slice(at);
        if (t === `[${k}]` || /^\[[^[\]]*\]\S*$/.test(t)) continue;
        console.log(
          `${book} ${tags.chapter}:${v}\n  BSB ${bsb.verses.find((x) => x.v === v)?.text}\n  KJV ${t}`,
        );
      }
    }
  }
}
if (!existsSync(OUT)) process.exit(1);
console.log(
  `${chapters} chapters carried: ${ranges} quotes placed, ${unsure} marked unsure, ${dropped} not placed.`,
);
