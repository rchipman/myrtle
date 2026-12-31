import manifest from "../../content/art/ideas.json";
import { bookArt, type ArtSlot } from "./book-art";
import { parseRef } from "./bible/reference";
import { passageChapterArt } from "./chapter-art";
import { IdeaArtManifest, type BookArtImage } from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";

const parsed = IdeaArtManifest.parse(manifest);

/** Drafts show while SHOW_DRAFTS is on, as for content (see `isVisible`). */
const visible = (status: "draft" | "approved") =>
  status === "approved" || SHOW_DRAFTS;

/**
 * The pictures for an idea's pages (content/art/ideas.json): slot 0 for the
 * opening page, then one per page of reading. Empty when none are listed.
 */
export function ideaPageArt(book: string, idea: string): ArtSlot[] {
  return (parsed.ideas[`${book}/${idea}`] ?? []).map((s) => ({
    brief: s.brief,
    image: s.image && visible(s.image.status) ? s.image : undefined,
    ...(s.paragraph !== undefined && { paragraph: s.paragraph }),
  }));
}

/**
 * The picture under each of an idea's paragraphs on a Path card, by the
 * paragraph's place in `body` (path-slide-pictures-genesis). The page, the
 * narration and the tests all take it from here.
 */
export function paragraphArt(
  book: string,
  idea: string,
): Array<BookArtImage | undefined> {
  const out: Array<BookArtImage | undefined> = [];
  for (const s of ideaPageArt(book, idea))
    if (s.paragraph !== undefined) out[s.paragraph] = s.image;
  return out;
}

/**
 * An idea's pictures, never none (Rob, 2026-12-13: an idea with no art of
 * its own opened on a bare page): its own, else the outside picture of a
 * chapter in its own book that it sends the reader to from the chapter's
 * start (passageChapterArt: no Babel for Gen 11:27; another book's can
 * miss the point: Gal 4's is Hagar), else its book's opening picture.
 */
export function ideaPictures(
  book: string,
  idea: string,
  whereToRead: string[] = [],
): ArtSlot[] {
  const own = ideaPageArt(book, idea);
  if (own.some((s) => s.image)) return own;
  const osis = parseRef(whereToRead[0] ?? "")?.ranges[0]?.start.book;
  const seen = new Set<string>();
  const chapters: ArtSlot[] = [];
  for (const ref of whereToRead) {
    for (const r of parseRef(ref)?.ranges ?? []) {
      const key = `${r.start.book} ${r.start.chapter}`;
      if (r.start.book !== osis || seen.has(key)) continue;
      // a chapter is spent only once its picture is taken: a later passage
      // in it may meet the scene's verses where an earlier one missed
      const image = passageChapterArt(r);
      if (!image) continue;
      seen.add(key);
      chapters.push({ brief: key, image });
    }
  }
  if (chapters.length) return chapters;
  const hero = bookArt(book, "hero");
  return hero?.image ? [hero] : own;
}
