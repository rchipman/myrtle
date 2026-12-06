/**
 * What the Read shelf and an opened book need, built from loaded content:
 * every one of the 66 books as a spine, and a written book's two pages.
 */
import { BOOKS } from "@/lib/bible/books";
import { bookArt, type ArtSlot } from "@/lib/book-art";
import { canonGenre, GENRE_LABEL, spineSize, type Genre } from "./read";
import { GENRES, type Book, type Certainty } from "./schema";
import { visibleBooks, visibleIdeas } from "./site-content";

export type OpenBook = {
  id: string;
  title: string;
  draft: boolean;
  genre: string;
  bigIdea: string;
  readingMinutes: number;
  hero?: ArtSlot;
  context: Array<{
    label: string;
    text: string;
    certainty: Certainty;
    art?: ArtSlot;
  }>;
  ideas: Array<{ id: string; title: string }>;
};

export type ShelfBook = {
  osis: string;
  name: string;
  size: { height: number; width: number };
  /** Present when Myrtle has written the book: its id. */
  id?: string;
};

export type ShelfGroup = { genre: Genre; label: string; books: ShelfBook[] };

const CONTEXT: Array<[label: string, key: keyof Book["context"]]> = [
  ["Author", "author"],
  ["Written for", "audience"],
  ["Setting", "setting"],
  ["Written", "date"],
  ["Earliest copies", "manuscripts"],
];

export function shelfGroups(): ShelfGroup[] {
  const written = new Map(visibleBooks().map((b) => [b.osis, b.id]));
  const shelf = BOOKS.map((info) => ({
    osis: info.osis,
    name: info.name,
    size: spineSize(info.chapters),
    id: written.get(info.osis),
  }));
  return GENRES.map((genre) => ({
    genre,
    label: GENRE_LABEL[genre],
    books: shelf.filter((s) => canonGenre(s.osis) === genre),
  }));
}

export function openBook(b: Book): OpenBook {
  return {
    id: b.id,
    title: b.title,
    draft: b.status === "draft",
    genre: GENRE_LABEL[b.genre],
    bigIdea: b.bigIdea,
    readingMinutes: b.readingMinutes,
    hero: bookArt(b.id, "hero"),
    context: CONTEXT.flatMap(([label, key]) => {
      const c = b.context[key];
      return c
        ? [
            {
              label,
              text: c.text,
              certainty: c.certainty,
              art: bookArt(b.id, key),
            },
          ]
        : [];
    }),
    ideas: visibleIdeas(b.id).map((i) => ({ id: i.id, title: i.title })),
  };
}
