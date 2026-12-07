/**
 * The read-along timings of a chapter of the BSB: when each word of Bob
 * Souer's public-domain reading is spoken (scripts/audio/align.py). The
 * reading itself streams from openbible.com; nothing is hosted here.
 */
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type ChapterAudio = {
  src: string;
  narrator: string;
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
): ChapterAudio | undefined {
  const file = join(process.cwd(), "data/audio/bsb", osis, `${chapter}.json`);
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, "utf8")) as ChapterAudio;
}
