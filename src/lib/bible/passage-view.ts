/**
 * Shapes a scripture reference into blocks for display (verse numbers, section
 * headings, gaps between separate ranges). Pure: the chapter lookup is injected,
 * so this is testable without reading files and the app passes `getChapter`.
 */
import { expandRef, type VerseId } from "./reference";

export type PassageVerse = {
  chapter: number;
  verse: number;
  /** What to print as the superscript: "16", or "2:1" where the chapter changes. */
  label: string;
  text: string;
  /** Words of Jesus, as [start, end) ranges of `text` (BSB only). */
  wj?: Array<[number, number]>;
};

export type PassageBlock =
  | { type: "heading"; text: string }
  | { type: "verses"; verses: PassageVerse[] };

type ChapterLike = {
  headings?: Array<{ before: number; text: string }>;
  verses: Array<{
    v: number;
    text: string;
    omitted?: true;
    wj?: Array<[number, number]>;
  }>;
};

export function buildPassageBlocks(
  ref: string,
  chapterOf: (book: string, chapter: number) => ChapterLike,
): PassageBlock[] {
  const blocks: PassageBlock[] = [];
  let current: PassageVerse[] | null = null;
  let prev: VerseId | null = null;
  let lastChapter: number | null = null;

  for (const id of expandRef(ref)) {
    const chapter = chapterOf(id.book, id.chapter);
    const verse = chapter.verses[id.verse - 1];
    if (!verse) continue;

    const contiguous =
      prev !== null &&
      prev.book === id.book &&
      ((prev.chapter === id.chapter && prev.verse + 1 === id.verse) ||
        (prev.chapter + 1 === id.chapter && id.verse === 1));
    // Only a heading inside a run: one on a range's first verse would repeat the passage's own title.
    const heading = contiguous
      ? chapter.headings?.find((h) => h.before === id.verse)
      : undefined;

    // A gap or a section heading starts a new run of verses.
    if (!contiguous || heading) current = null;
    if (heading) blocks.push({ type: "heading", text: heading.text });
    prev = id;

    if (verse.omitted || !verse.text) continue; // numbering still advances
    if (!current) {
      current = [];
      blocks.push({ type: "verses", verses: current });
    }
    current.push({
      chapter: id.chapter,
      verse: id.verse,
      // Name the chapter wherever it changes within the passage ("2:1").
      label:
        lastChapter !== null && lastChapter !== id.chapter
          ? `${id.chapter}:${id.verse}`
          : String(id.verse),
      text: verse.text,
      ...(verse.wj && { wj: verse.wj }),
    });
    lastChapter = id.chapter;
  }
  return blocks;
}
