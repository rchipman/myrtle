/**
 * The read-along timings of a chapter: when each word of a public-domain
 * reading is spoken (scripts/audio/align.py). The BSB is Bob Souer's, from
 * openbible.com; the KJV is a LibriVox reading, one file a chapter with a
 * spoken intro, so its timings carry the window to play. The readings stream
 * from their sites; nothing is hosted here.
 */
import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type ChapterAudio = {
  src: string;
  narrator: string;
  /** Where it comes from, when not openbible.com ("LibriVox (public domain)"). */
  source?: string;
  /** Said under the player: why this chapter has another reader (the
   * LibriVox KJV reading skips it, so another LibriVox reader stands in). */
  note?: string;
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

export function chapterAudio(
  osis: string,
  chapter: number,
  version: "BSB" | "KJV" = "BSB",
): ChapterAudio | undefined {
  const file = join(
    process.cwd(),
    "data/audio",
    version.toLowerCase(),
    osis,
    `${chapter}.json`,
  );
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, "utf8")) as ChapterAudio;
}

/** The book's chapters read aloud in this version, in order. */
export function narratedChapters(
  osis: string,
  version: "BSB" | "KJV" = "BSB",
): number[] {
  const dir = join(process.cwd(), "data/audio", version.toLowerCase(), osis);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((f) => /^(\d+)\.json$/.exec(f)?.[1])
    .filter((n): n is string => !!n)
    .map(Number)
    .sort((a, b) => a - b);
}
