import manifest from "../../content/art/chapters.json";
import { ChapterArtManifest, type BookArtImage } from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";

const parsed = ChapterArtManifest.parse(manifest);

/**
 * A chapter's outside picture (a painting, a statue, a manuscript), cited
 * wherever it shows. Drafts show while SHOW_DRAFTS is on, as for content.
 */
export function chapterArt(
  osis: string,
  chapter: number,
): BookArtImage | undefined {
  const img = parsed.chapters[`${osis} ${chapter}`];
  return img && (img.status === "approved" || SHOW_DRAFTS) ? img : undefined;
}
