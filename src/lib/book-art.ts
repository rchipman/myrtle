import manifest from "../../content/art/books.json";
import {
  BookArtManifest,
  type BookArtImage,
  type BookArtSlotKey,
} from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";

const parsed = BookArtManifest.parse(manifest);

/** Drafts show while SHOW_DRAFTS is on, as for content (see `isVisible`). */
const visible = (status: "draft" | "approved") =>
  status === "approved" || SHOW_DRAFTS;

/** What a slot shows: a chosen image, or a placeholder that says what will go there. */
export type ArtSlot = { brief: string; image?: BookArtImage };

/** A book's picture for one slot; a placeholder brief when nothing is chosen. */
export function bookArt(
  book: string,
  slot: BookArtSlotKey,
): ArtSlot | undefined {
  const s = parsed.books[book]?.[slot];
  if (!s) return undefined;
  return {
    brief: s.brief,
    image: s.image && visible(s.image.status) ? s.image : undefined,
  };
}
