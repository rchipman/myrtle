import "server-only";
/**
 * What the read-along's panel turns to, verse by verse (Rob, 2026-12-07:
 * "have the context panel jump to the speaker, concept, location, event, or
 * artifact its referring to in the story - including one for God").
 *
 * The speaker comes from the dialogue tags and needs nothing here. The rest
 * is written per chapter when a book is hydrated (docs/plans/hydrate-book.md,
 * step 5e): content/books/<id>/cues/<chapter>.json, each cue a run of verses
 * and what they are about. A cue points at something the panel already
 * shows ("name:abraham", "event:flood", "idea:good-world", "word:altar",
 * "god"), or brings its own short note ("thing"): an artifact or idea the
 * panel has no entry for, like the ark or the lights in the sky.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cueVerses, type CueFile } from "@/lib/cues";

/** A thing or idea a cue brings its own note for. */
export type ChapterThing = {
  key: string;
  title: string;
  text: string;
  verses: number[];
};

export function cueFile(book: string, chapter: number): CueFile | undefined {
  const file = join(
    process.cwd(),
    "content/books",
    book,
    "cues",
    `${chapter}.json`,
  );
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, "utf8")) as CueFile;
}

/**
 * The chapter's cues as the panel and the player use them: each verse's
 * cue (the first that covers it) by its panel key, and the things that
 * bring their own note.
 */
export function chapterCues(
  book: string,
  chapter: number,
): {
  byVerse: Record<number, string>;
  things: ChapterThing[];
  scenes: NonNullable<CueFile["scenes"]>;
  pictures: NonNullable<CueFile["pictures"]>;
} {
  const byVerse: Record<number, string> = {};
  const things: ChapterThing[] = [];
  const file = cueFile(book, chapter);
  for (const [i, c] of (file?.cues ?? []).entries()) {
    const verses = cueVerses(c.at) ?? [];
    let key = c.to;
    if (c.to === "thing") {
      key = `thing:${i}`;
      things.push({ key, title: c.title ?? "", text: c.text ?? "", verses });
    }
    for (const v of verses) byVerse[v] ??= key;
  }
  return {
    byVerse,
    things,
    scenes: file?.scenes ?? [],
    pictures: file?.pictures ?? [],
  };
}
