/**
 * A quote heard aloud (Rob, 2026-12-09: "wherever we quote the bible in the
 * quote component, we should allow the user to listen to that verse with
 * their current ambiance settings"): the quoted verses' window in the
 * chapter's reading, and the music and scene sounds under them. Only whole
 * verses of one chapter in a narrated book; an excerpt is heard as the
 * verses it was cut from.
 */
import "server-only";
import type { Bed } from "@/components/bible/sound-bed";
import { parseRef } from "@/lib/bible/reference";
import {
  getPassage,
  passageText,
  quoteAlternate,
  quoteSegments,
} from "@/lib/bible/text-core";
import { textNoteFor } from "@/lib/bible/text-notes";
import type { SpeechSpan } from "@/lib/speech";
import type { Translation } from "@/lib/content/schema";
import { chapterAudio } from "./chapter-audio";
import { chapterBeds } from "./sound-beds";

export type QuoteListen = {
  src: string;
  narrator: string;
  /** The window to play in the file, in ms. */
  start: number;
  end: number;
  /** The first verse, which picks the beds. */
  verse: number;
  beds: Bed[];
};

export function quoteListen(
  ref: string,
  translation: Translation,
): QuoteListen | undefined {
  const parsed = parseRef(ref);
  if (!parsed || parsed.ranges.length !== 1) return undefined;
  const { start, end } = parsed.ranges[0];
  if (start.book !== end.book || start.chapter !== end.chapter)
    return undefined;
  const audio = chapterAudio(start.book, start.chapter, translation);
  // a chapter read across files would need the player's piecing; skip it
  if (!audio || audio.pieces) return undefined;
  const verses = audio.verses.filter(
    (v) => v.v >= start.verse && v.v <= end.verse,
  );
  if (!verses.length) return undefined;
  const { beds } = chapterBeds(start.book, start.chapter);
  return {
    src: audio.src,
    narrator: audio.narrator,
    start: verses[0].start,
    end: verses[verses.length - 1].end,
    verse: start.verse,
    beds: beds.filter((b) => b.to >= start.verse && b.from <= end.verse),
  };
}

/**
 * What a quote view carries beside its words: the speakers' runs, the same
 * verses in the other translation, and each version read aloud.
 */
export function quoteExtras(q: {
  ref: string;
  translation: Translation;
  text: string;
  speech?: SpeechSpan[];
}) {
  const alt = quoteAlternate(q);
  const note = textNoteFor(q.translation, q.ref);
  const altNote = alt && textNoteFor(alt.translation, q.ref);
  const numbers = verseNumbers(q.translation, q.ref, q.text);
  const altNums = alt && verseNumbers(alt.translation, q.ref, alt.text);
  return {
    segments: quoteSegments(q),
    ...(numbers && { numbers }),
    listen: quoteListen(q.ref, q.translation),
    ...(note && { note }),
    alt: alt && {
      ...alt,
      listen: quoteListen(q.ref, alt.translation),
      ...(altNums && { numbers: altNums }),
      ...(altNote && { note: altNote }),
    },
  };
}

/**
 * A whole passage as a quote view, read from the BSB with all its extras, or
 * undefined when the reference doesn't parse or the BSB leaves it out (the
 * echoes page, Rob, 2026-12-13).
 */
export function passageQuote(ref: string) {
  const parsed = parseRef(ref);
  const text = parsed ? passageText("BSB", parsed) : "";
  if (!text) return undefined;
  const q = { ref, translation: "BSB" as const, text };
  return { ...q, ...quoteExtras(q) };
}

/**
 * Where each verse of a quote starts in its text, for its numbers (Rob,
 * 2026-12-17: every quote of more than one verse shows them). A verse counts
 * when its opening words are found, in order, inside the quote, so an excerpt
 * that starts or ends mid-verse numbers only the verses that begin in it.
 * None unless two or more verses begin inside it.
 */
export function verseNumbers(
  translation: Translation,
  ref: string,
  text: string,
) {
  const verses = getPassage(translation, ref).filter((v) => !v.omitted);
  if (verses.length < 2) return undefined;
  const marks: { at: number; n: number }[] = [];
  let from = 0;
  for (const v of verses) {
    const open = v.text.slice(0, 24);
    const at = open ? text.indexOf(open, from) : -1;
    if (at < 0) continue;
    marks.push({ at, n: v.verse });
    from = at + open.length;
  }
  return marks.length < 2 ? undefined : marks;
}
