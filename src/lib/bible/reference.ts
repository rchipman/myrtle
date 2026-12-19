/**
 * Scripture references: parse what writers type ("Ruth 1:16–17", "Gen 12:1-3; 15:5",
 * "1 Cor 13", "Jude 3") into OSIS ranges, expand them to verses, and format them
 * back for display.
 *
 * Parsing uses OpenBible.info's Bible Passage Reference Parser (MIT). Versification
 * is the standard English one shared by the BSB and KJV, and references to chapters
 * or verses that don't exist are rejected.
 */
import { bcv_parser } from "bible-passage-reference-parser/esm/bcv_parser.js";
import * as en from "bible-passage-reference-parser/esm/lang/en.js";
import verseIndex from "../../../data/bible/bsb/index.json";
import { BOOK_BY_OSIS, BOOKS, bookIndex } from "./books";

export type VerseId = { book: string; chapter: number; verse: number };
export type Range = { start: VerseId; end: VerseId };
export type ParsedRef = { input: string; osis: string; ranges: Range[] };

const COUNTS = verseIndex.chapters as Record<string, number[]>;

let parser: bcv_parser | undefined;
function getParser() {
  if (!parser) {
    parser = new bcv_parser(en);
    parser.set_options({
      osis_compaction_strategy: "bcv", // always book.chapter.verse
      consecutive_combination_strategy: "separate",
      passage_existence_strategy: "bcv", // reject chapters/verses that don't exist
      book_alone_strategy: "full",
      invalid_passage_strategy: "ignore",
      sequence_combination_strategy: "separate",
    });
  }
  return parser;
}

function toVerseId(osis: string): VerseId {
  const [book, chapter, verse] = osis.split(".");
  return { book, chapter: Number(chapter), verse: Number(verse) };
}

/**
 * Parses a human reference. Returns null unless the whole input is a valid
 * reference (no unrecognised text left over, every passage exists).
 */
export function parseRef(input: string): ParsedRef | null {
  const text = input.trim();
  if (!text) return null;
  if (parsed.has(text)) return parsed.get(text)!;
  const out = freezeRef(parseUncached(text));
  if (parsed.size >= PARSED_MAX) parsed.clear();
  parsed.set(text, out);
  return out;
}

/**
 * Each reference parsed once per server (fast pages, step 2, 2026-12-13):
 * the parser took about half of a page's server time, because the same
 * references are parsed again on every page and in every list. Results are
 * frozen, since they are shared. Capped so typed input can't grow it forever.
 */
const parsed = new Map<string, ParsedRef | null>();
const PARSED_MAX = 50_000;

function freezeRef(ref: ParsedRef | null): ParsedRef | null {
  if (!ref) return null;
  for (const r of ref.ranges) {
    Object.freeze(r.start);
    Object.freeze(r.end);
    Object.freeze(r);
  }
  Object.freeze(ref.ranges);
  return Object.freeze(ref);
}

function parseUncached(text: string): ParsedRef | null {
  const p = getParser().parse(text);
  const found: Array<{ osis: string; indices: [number, number] }> =
    p.osis_and_indices();
  if (found.length === 0) return null;
  // Every character outside the recognised passages must be separators only.
  let rest = text;
  for (const f of [...found].sort((a, b) => b.indices[0] - a.indices[0]))
    rest = rest.slice(0, f.indices[0]) + rest.slice(f.indices[1]);
  if (/[^\s,;.]/.test(rest)) return null;

  const osis = found.map((f) => f.osis).join(",");
  const ranges = osis.split(",").map((part) => {
    const [a, b = a] = part.split("-");
    return { start: toVerseId(a), end: toVerseId(b) };
  });
  if (ranges.some((r) => !COUNTS[r.start.book] || !COUNTS[r.end.book]))
    return null;
  return { input: text, osis, ranges };
}

/** True when the string is a single valid reference. */
export const isValidRef = (input: string) => parseRef(input) !== null;

/** Every verse a reference covers, in order. */
export function expandRef(ref: ParsedRef | string): VerseId[] {
  const parsed = typeof ref === "string" ? parseRef(ref) : ref;
  if (!parsed) throw new Error(`not a valid reference: "${ref}"`);
  const out: VerseId[] = [];
  for (const { start, end } of parsed.ranges) {
    let { book, chapter, verse } = start;
    for (;;) {
      out.push({ book, chapter, verse });
      if (book === end.book && chapter === end.chapter && verse === end.verse)
        break;
      if (verse < COUNTS[book][chapter - 1]) verse++;
      else if (chapter < COUNTS[book].length) {
        chapter++;
        verse = 1;
      } else {
        const next = BOOKS[bookIndex(book) + 1];
        if (!next)
          throw new Error(`range runs past Revelation: ${parsed.input}`);
        book = next.osis;
        chapter = 1;
        verse = 1;
      }
    }
  }
  return out;
}

const name = (osis: string) => BOOK_BY_OSIS.get(osis)?.name ?? osis;
const singleChapter = (osis: string) => COUNTS[osis]?.length === 1;

/** Display form: "Ruth 1:16–17", "Genesis 12:1–3; 15:5", "1 Corinthians 13", "Jude 3". */
export function formatRef(ref: ParsedRef | string): string {
  const parsed = typeof ref === "string" ? parseRef(ref) : ref;
  if (!parsed) throw new Error(`not a valid reference: "${ref}"`);
  const parts: string[] = [];
  let prevBook = "";
  let prevChapter = 0;
  for (const { start: s, end: e } of parsed.ranges) {
    const wholeChapters =
      s.verse === 1 &&
      e.verse === COUNTS[e.book][e.chapter - 1] &&
      !singleChapter(s.book);
    const cv = (v: VerseId) =>
      singleChapter(v.book) ? `${v.verse}` : `${v.chapter}:${v.verse}`;
    let label: string;
    if (s.book !== e.book)
      label = `${name(s.book)} ${cv(s)}–${name(e.book)} ${cv(e)}`;
    else if (wholeChapters)
      label =
        s.chapter === e.chapter ? `${s.chapter}` : `${s.chapter}–${e.chapter}`;
    else if (s.chapter !== e.chapter) label = `${cv(s)}–${cv(e)}`;
    else if (s.verse === e.verse) label = cv(s);
    else label = `${cv(s)}–${e.verse}`;

    if (s.book !== e.book) parts.push(`; ${label}`);
    else if (s.book !== prevBook) parts.push(`; ${name(s.book)} ${label}`);
    else if (
      s.chapter === prevChapter &&
      !wholeChapters &&
      !label.includes(":")
    )
      parts.push(`, ${label}`);
    else if (s.chapter === prevChapter && !wholeChapters)
      parts.push(`, ${label.slice(label.indexOf(":") + 1)}`);
    else parts.push(`; ${label}`);
    prevBook = e.book;
    prevChapter = e.chapter;
  }
  return parts.join("").slice(2);
}

/**
 * The chapter or chapters a reference opens in, as a search title names a
 * passage: "Num 22:1-41" gives "Numbers 22", "Gen 11:27-12:9" "Genesis
 * 11–12", "Jude 3" just "Jude". Its first range only; undefined if invalid.
 */
export function chapterLabel(ref: string): string | undefined {
  const r = parseRef(ref)?.ranges[0];
  if (!r) return undefined;
  const { start: s, end: e } = r;
  const book = name(s.book);
  if (singleChapter(s.book)) return book;
  return s.book !== e.book || s.chapter === e.chapter
    ? `${book} ${s.chapter}`
    : `${book} ${s.chapter}–${e.chapter}`;
}

/** Sort key for ordering references canonically. */
export const verseKey = (v: VerseId) =>
  bookIndex(v.book) * 1e6 + v.chapter * 1e3 + v.verse;
