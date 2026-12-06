import manifest from "../../content/art/chapters.json";
import { ChapterArtManifest, type BookArtImage } from "./content/schema";

const parsed = ChapterArtManifest.parse(manifest);

/**
 * A chapter's outside picture (a painting, a statue, a manuscript), cited
 * wherever it shows. Drafts show in development only, as for content.
 */
export function chapterArt(
  osis: string,
  chapter: number,
): BookArtImage | undefined {
  const img = parsed.chapters[`${osis} ${chapter}`];
  return img &&
    (img.status === "approved" || process.env.NODE_ENV !== "production")
    ? img
    : undefined;
}
