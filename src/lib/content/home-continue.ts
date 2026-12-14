/**
 * What the home page's continue card needs for one book (Rob, 2026-12-14):
 * its cover's name, era and kind, its chapter count, its opening picture,
 * and its key ideas with a picture each. Served one book at a time from
 * /api/home-continue/[book], so the home page carries none of it.
 */
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { bookArt } from "@/lib/book-art";
import { ideaPictures } from "@/lib/idea-art";
import type { BookArtImage } from "./schema";
import { canonGenre } from "./read";
import { visibleBooks, visibleIdeas } from "./site-content";

export type HomeContinueBook = {
  slug: string;
  osis: string;
  name: string;
  era?: string;
  genre: string;
  chapters: number;
  /** Written by Myrtle: its page, /read/<id>. */
  id?: string;
  image?: BookArtImage;
  ideas: Array<{ id: string; title: string; image?: BookArtImage }>;
};

export const homeContinueSlugs = () => BOOKS.map((b) => bookSlug(b));

export function homeContinueBook(slug: string): HomeContinueBook | undefined {
  const info = BOOKS.find((b) => bookSlug(b) === slug);
  if (!info) return undefined;
  const b = visibleBooks().find((x) => x.osis === info.osis);
  return {
    slug,
    osis: info.osis,
    name: info.name,
    era: b?.storyPlace,
    genre: canonGenre(info.osis),
    chapters: info.chapters,
    id: b?.id,
    image: bookArt(slug, "hero")?.image,
    ideas: b
      ? visibleIdeas(b.id).map((i) => ({
          id: i.id,
          title: i.title,
          image: ideaPictures(b.id, i.id, i.whereToRead).find((s) => s.image)
            ?.image,
        }))
      : [],
  };
}
