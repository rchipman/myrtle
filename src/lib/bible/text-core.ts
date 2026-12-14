/**
 * Bible text lookup shared by the app (via ./text, server-only) and the validator
 * scripts (which run under plain Node and can't import "server-only").
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Translation } from "@/lib/content/schema";
import { expandRef, parseRef, type ParsedRef, type VerseId } from "./reference";
import {
  findSpeechRanges,
  hasSpeech,
  speechSegments,
  wjQuoteRanges,
  type SpeechRange,
  type SpeechSegment,
  type SpeechSpan,
} from "../speech";
import { speechByVerse, type SpeechFile } from "../speech-tags";
import { BOOK_BY_OSIS, bookSlug } from "./books";

export type ChapterData = {
  translation: Translation;
  book: string;
  chapter: number;
  title?: string;
  headings?: Array<{ before: number; text: string }>;
  /** `wj`: words of Jesus, [start, end) offsets into `text` (BSB only; see scripts/import-bible.ts). */
  verses: Array<{
    v: number;
    text: string;
    omitted?: true;
    wj?: Array<[number, number]>;
  }>;
};

const DATA = join(process.cwd(), "data/bible");
const cache = new Map<string, ChapterData>();

export function getChapter(
  translation: Translation,
  book: string,
  chapter: number,
): ChapterData {
  const key = `${translation}/${book}/${chapter}`;
  let ch = cache.get(key);
  if (!ch) {
    ch = JSON.parse(
      readFileSync(
        join(DATA, translation.toLowerCase(), book, `${chapter}.json`),
        "utf8",
      ),
    ) as ChapterData;
    cache.set(key, ch);
  }
  return ch;
}

export function getVerse(translation: Translation, v: VerseId) {
  return getChapter(translation, v.book, v.chapter).verses[v.verse - 1];
}

/** The verses of a reference, with their ids. Omitted verses are included (empty text). */
export function getPassage(translation: Translation, ref: string | ParsedRef) {
  return expandRef(ref).map((id) => ({ ...id, ...getVerse(translation, id) }));
}

/** Plain text of a passage, verses joined by a space, omitted verses skipped. */
export function passageText(
  translation: Translation,
  ref: string | ParsedRef,
): string {
  return getPassage(translation, ref)
    .filter((v) => !v.omitted)
    .map((v) => v.text)
    .join(" ");
}

/** Only whitespace and the style of quotation marks are normalised (per the spec). */
export const normalizeForQuote = (s: string) =>
  s
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Whether `quote` is a verbatim excerpt of the passage. An ellipsis (… or ...)
 * may mark omitted words; each piece must then appear, in order, exactly as printed.
 * Returns the first piece that doesn't match, or null when the quote is verbatim.
 */
export function findQuoteMismatch(
  translation: Translation,
  ref: string,
  quote: string,
): string | null {
  const parsed = parseRef(ref);
  if (!parsed) return `"${ref}" is not a valid reference`;
  const text = normalizeForQuote(passageText(translation, parsed));
  let from = 0;
  for (const piece of normalizeForQuote(quote)
    .split(/\s*(?:…|\.\.\.)\s*/)
    .map((s) => s.trim())
    .filter(Boolean)) {
    const at = text.indexOf(piece, from);
    if (at < 0) return piece;
    from = at + piece.length;
  }
  return null;
}

/**
 * A quote split into plain runs and the words of God and Jesus, or undefined
 * when nobody in it is marked as speaking. Authored `speech` spans come first;
 * BSB quotes add the words of Jesus from the imported `wj` ranges.
 */
export function quoteSegments(q: {
  ref: string;
  translation: Translation;
  text: string;
  speech?: SpeechSpan[];
}): SpeechSegment[] | undefined {
  const ranges = findSpeechRanges(q.text, q.speech ?? []);
  const parsed = q.translation === "BSB" ? parseRef(q.ref) : null;
  if (parsed)
    ranges.push(
      ...wjQuoteRanges(
        q.text,
        getPassage(q.translation, parsed).filter((v) => !v.omitted),
      ),
    );
  // what the reader shows: the chapter's tagged dialogue, God's in gold
  if (parsed)
    ranges.push(...taggedQuoteRanges(q.text, getPassage("BSB", parsed)));
  const segments = speechSegments(q.text, ranges);
  return hasSpeech(segments) ? segments : undefined;
}

/**
 * The chapter's tagged dialogue (content/speech/, as the reader sets it:
 * src/lib/content/bible-chapter.ts) found in a quote of its verses: each
 * spoken run of a verse is looked for in the quote, in order, so an excerpt
 * keeps what it kept. Runs of God's words carry `who: "god"`; the rest are
 * dialogue.
 */
function taggedQuoteRanges(
  text: string,
  verses: Array<VerseId & { text: string }>,
): SpeechRange[] {
  const out: SpeechRange[] = [];
  const files = new Map<string, SpeechFile | null>();
  const bodies = new Map<string, Map<number, number>>();
  let from = 0;
  for (const verse of verses) {
    const key = `${verse.book} ${verse.chapter}`;
    if (!files.has(key)) {
      const info = BOOK_BY_OSIS.get(verse.book);
      // The folder is written out so the build copies only content/speech.
      const file = join(
        process.cwd(),
        "content/speech",
        info ? bookSlug(info) : "-",
        `${verse.chapter}.json`,
      );
      files.set(
        key,
        info && existsSync(file)
          ? (JSON.parse(readFileSync(file, "utf8")) as SpeechFile)
          : null,
      );
      const ch = getChapter("BSB", verse.book, verse.chapter);
      bodies.set(key, new Map(ch.verses.map((v) => [v.v, v.text.length])));
    }
    const file = files.get(key);
    if (!file) continue;
    const said = speechByVerse(
      file.quotes,
      bodies.get(key)!,
      () => undefined,
    ).get(verse.verse);
    // innermost quotes first (speechByVerse), each looked for from where
    // this verse's runs may start, so a quote inside a quote is found too
    let reach = from;
    for (const s of said ?? []) {
      // the run with its quotation marks, as the reader sets it; else its
      // words alone (an excerpt may cut the marks)
      const whole = verse.text.slice(s.start, s.end);
      const words = whole.replace(/^[\s“‘]+|[\s”’]+$/g, "");
      if (!words) continue;
      let run = whole;
      let at = text.indexOf(run, from);
      if (at < 0) at = text.indexOf((run = words), from);
      if (at < 0) continue;
      out.push({
        ...(s.divine && { who: s.divine }),
        start: at,
        end: at + run.length,
      });
      reach = Math.max(reach, at + run.length);
    }
    from = reach;
  }
  return out;
}

/**
 * The same verses in the other translation, for a quote of whole verses, so
 * it follows the reader's BSB/KJV setting (Rob, 2026-12-06). An excerpt is
 * cut from one version's wording and stays in it: undefined.
 */
export function quoteAlternate(q: {
  ref: string;
  translation: Translation;
  text: string;
  speech?: SpeechSpan[];
}):
  | { translation: Translation; text: string; segments?: SpeechSegment[] }
  | undefined {
  const parsed = parseRef(q.ref);
  if (!parsed) return undefined;
  if (
    normalizeForQuote(passageText(q.translation, parsed)) !==
    normalizeForQuote(q.text)
  )
    return undefined;
  const translation: Translation = q.translation === "BSB" ? "KJV" : "BSB";
  const text = passageText(translation, parsed);
  if (!text) return undefined;
  return {
    translation,
    text,
    segments: quoteSegments({ ref: q.ref, translation, text }),
  };
}
