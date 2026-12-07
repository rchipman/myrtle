import manifest from "../../content/art/ideas.json";
import type { ArtSlot } from "./book-art";
import { IdeaArtManifest } from "./content/schema";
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
  }));
}
