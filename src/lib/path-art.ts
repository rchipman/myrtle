import { bookArt } from "./book-art";
import type { BookArtImage, BookArtSlotKey } from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";

/**
 * Each path's openly licensed picture (Rob, 2026-12-07): what its card shows
 * when the reader has AI art hidden, or when the path has no painted scene
 * yet. Mostly borrowed from the opened books' pictures; the Christmas
 * nativity is its own file under /art/paths/, which the AI art setting never
 * hides.
 */
const PATH_PLAIN: Record<string, [string, BookArtSlotKey] | BookArtImage> = {
  "whole-story": ["genesis", "hero"], // Cole, The Garden of Eden
  "the-exodus": ["exodus", "author"], // Champaigne, Moses with the Ten Commandments
  "jesus-in-the-old-testament": ["mark", "hero"], // Duccio, the Marys at the tomb
  "how-we-got-the-bible": ["ruth", "date"], // Gottlieb, Torah Scribe
  christmas: {
    src: "/art/paths/christmas.webp",
    alt: "Shepherds crowd round Mary and Joseph as the newborn Jesus lies glowing in the manger.",
    title: "Gerard van Honthorst, Adoration of the Shepherds, 1622",
    credit:
      "Wallraf-Richartz-Museum, Cologne. Public domain, via Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Gerard_van_Honthorst_-_Adoration_of_the_Shepherds_(1622).jpg",
    focus: [0.55, 0.5],
    status: "draft",
  },
};

export function pathPlain(id: string): BookArtImage | undefined {
  const at = PATH_PLAIN[id];
  if (!at) return undefined;
  if (Array.isArray(at)) return bookArt(...at)?.image;
  return at.status === "approved" || SHOW_DRAFTS ? at : undefined;
}
