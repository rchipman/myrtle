/**
 * The read-along timings of a chapter: when each word of a public-domain
 * reading is spoken (scripts/audio/align.py). The BSB is Bob Souer's, from
 * openbible.com; the KJV is a LibriVox reading, one file a chapter with a
 * spoken intro, so its timings carry the window to play. openbible.com's AI
 * voices (narrators.ts) can read instead, where they are timed: the listener
 * picks one, or one stands in where the version's own reader has no reading.
 * The timings name each reading's own site; the players ask mediaUrl for the
 * media host's copy of it (readings-mirror-r2).
 */
import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  defaultNarrator,
  fallbackNarrator,
  narratorById,
  narratorsOf,
  readerGainDb,
  type Narrator,
  type Version,
} from "./narrators";

export type ChapterAudio = {
  src: string;
  narrator: string;
  /** The voice's id in narrators.ts, when it is not the version's default. */
  voice?: string;
  /** A computer voice (openbible.com's AI readers): the player says so. */
  ai?: boolean;
  /** Read by another voice because the default reader has no reading of
   * this chapter: the player calls it out. */
  fallback?: boolean;
  /** Where it comes from, when not openbible.com ("LibriVox (public domain)"). */
  source?: string;
  /** Said under the player: why this chapter has another reader (the
   * LibriVox KJV reading skips it, so another LibriVox reader stands in). */
  note?: string;
  /** How far the player raises it to the narrator's level, in dB
   * (narrators.ts, narrator-reader-loudness-match); absent when 0. */
  gainDb?: number;
  /** The chapter's window in the file, in ms, when the file holds more. */
  start?: number;
  end?: number;
  /** A chapter read across files (one LibriVox part ends partway through
   * it): each stretch, in ms of its own file, and where it begins on the
   * chapter's clock. The verses' times are on that clock, which for the
   * first piece is its file's own time. */
  pieces?: Array<{ src: string; start: number; end: number; at: number }>;
  /** How long the chapter's reading is, in ms (end - start, when windowed). */
  duration: number;
  /** Each verse: start and end in ms, and its words as [from, to) offsets
   * into the verse's text with their start and end in ms. */
  verses: Array<{
    v: number;
    start: number;
    end: number;
    words: Array<[from: number, to: number, start: number, end: number]>;
  }>;
};

function readTimings(
  dir: string,
  osis: string,
  chapter: number,
): ChapterAudio | undefined {
  const file = join(process.cwd(), "data/audio", dir, osis, `${chapter}.json`);
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, "utf8")) as ChapterAudio;
}

/** A voice's timed reading of the chapter, labelled with who reads it. */
function voiced(
  n: Narrator,
  osis: string,
  chapter: number,
): ChapterAudio | undefined {
  const audio = readTimings(n.dir, osis, chapter);
  if (!audio) return undefined;
  return n.ai ? { ...audio, narrator: n.name, voice: n.id, ai: true } : audio;
}

/**
 * The chapter read aloud. With no voice named, the version's own reader,
 * except where that reader skips the chapter (the four the LibriVox KJV
 * reading leaves out, and any chapter with no reading at all): there the
 * AI voice reads it, with a note saying why, once its reading is timed.
 * Until then another LibriVox reader stands in, as before (2026-12-10).
 * A voice named but not timed for this chapter gets the same.
 */
export function chapterAudio(
  osis: string,
  chapter: number,
  version: Version = "BSB",
  voice?: string,
): ChapterAudio | undefined {
  const audio = reading(osis, chapter, version, voice);
  const gainDb = audio && readerGainDb(version, audio.narrator);
  return gainDb ? { ...audio, gainDb } : audio;
}

function reading(
  osis: string,
  chapter: number,
  version: Version,
  voice?: string,
): ChapterAudio | undefined {
  const own = defaultNarrator(version);
  const picked = voice ? narratorById(version, voice) : undefined;
  if (picked && picked.id !== own.id) {
    const audio = voiced(picked, osis, chapter);
    if (audio) return audio;
  }
  const standing = readTimings(own.dir, osis, chapter);
  // a reading of its own, read by the reader himself
  if (standing && !standing.note) return standing;
  const ai = voiced(fallbackNarrator(version), osis, chapter);
  if (ai)
    return {
      ...ai,
      fallback: true,
      note: standing
        ? `${own.name}'s reading skips this chapter, so ${ai.narrator}, an AI voice, reads it here.`
        : `${own.name} has no reading of this chapter, so ${ai.narrator}, an AI voice, reads it here.`,
    };
  return standing;
}

/**
 * The voices that can read this chapter, for the player's picker: first
 * whoever reads it unasked (the version's own reader, or the voice standing
 * in for him), then each AI voice with a timed reading of it.
 */
export function chapterVoices(
  osis: string,
  chapter: number,
  version: Version = "BSB",
): Array<Pick<Narrator, "id" | "name" | "ai">> {
  const own = chapterAudio(osis, chapter, version);
  if (!own) return [];
  const first = {
    id: own.voice ?? defaultNarrator(version).id,
    name: own.narrator,
    ai: !!own.ai,
  };
  return [
    first,
    ...narratorsOf(version)
      .filter(
        (n) =>
          n.ai &&
          n.id !== first.id &&
          existsSync(
            join(process.cwd(), "data/audio", n.dir, osis, `${chapter}.json`),
          ),
      )
      .map(({ id, name, ai }) => ({ id, name, ai })),
  ];
}

/** The book's chapters read aloud in this version, in order. */
export function narratedChapters(
  osis: string,
  version: Version = "BSB",
): number[] {
  const dir = join(process.cwd(), "data/audio", version.toLowerCase(), osis);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((f) => /^(\d+)\.json$/.exec(f)?.[1])
    .filter((n): n is string => !!n)
    .map(Number)
    .sort((a, b) => a - b);
}
