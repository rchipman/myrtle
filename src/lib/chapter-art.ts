import manifest from "../../content/art/chapters.json";
import type { Range } from "./bible/reference";
import { ChapterArtManifest, type ChapterArtImage } from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";

const parsed = ChapterArtManifest.parse(manifest);

/**
 * A chapter's outside picture (a painting, a statue, a manuscript), cited
 * wherever it shows. Drafts show while SHOW_DRAFTS is on, as for content.
 */
export function chapterArt(
  osis: string,
  chapter: number,
): ChapterArtImage | undefined {
  const img = parsed.chapters[`${osis} ${chapter}`];
  return img && (img.status === "approved" || SHOW_DRAFTS) ? img : undefined;
}

/**
 * A chapter's picture for a passage read, taken by the verses read
 * (further-picture-by-verses, from idea-212: Abraham's call, Gen 11:27-12:9,
 * showed Bruegel's Tower of Babel, Gen 11:1-9). The picture of the chapter
 * the passage starts in is taken where the verses it shows (`verses`) meet
 * the passage's; one with no verses stands for the chapter from its start,
 * so it is taken only where the passage starts the chapter. Otherwise none,
 * as for a chapter with no picture.
 */
export function passageChapterArt(r: Range): ChapterArtImage | undefined {
  const { book, chapter, verse: from } = r.start;
  const img = chapterArt(book, chapter);
  if (!img) return undefined;
  if (!img.verses) return from === 1 ? img : undefined;
  const to =
    r.end.book === book && r.end.chapter === chapter ? r.end.verse : Infinity;
  const [first, last] = img.verses;
  return first <= to && last >= from ? img : undefined;
}
