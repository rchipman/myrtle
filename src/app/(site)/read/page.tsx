import type { Metadata } from "next";
import {
  Bookshelf,
  type ShelfBook,
  type ShelfGroup,
} from "@/components/myrtle/bookshelf";
import { BOOKS } from "@/lib/bible/books";
import { canonGenre, GENRE_LABEL, spineSize } from "@/lib/content/read";
import { GENRES, type Book } from "@/lib/content/schema";
import { visibleBooks, visibleIdeas } from "@/lib/content/site-content";

export const metadata: Metadata = {
  title: "Read",
  description:
    "Every book of the Bible, its arcs and its big ideas, boiled down.",
};

const CONTEXT: Array<[label: string, key: keyof Book["context"]]> = [
  ["Author", "author"],
  ["Written for", "audience"],
  ["Setting", "setting"],
  ["Written", "date"],
  ["Earliest copies", "manuscripts"],
];

export default function Page() {
  const written = new Map(visibleBooks().map((b) => [b.osis, b]));
  const shelf: ShelfBook[] = BOOKS.map((info) => {
    const b = written.get(info.osis);
    return {
      osis: info.osis,
      name: info.name,
      chapters: info.chapters,
      size: spineSize(info.chapters),
      book: b && {
        id: b.id,
        title: b.title,
        draft: b.status === "draft",
        bigIdea: b.bigIdea,
        readingMinutes: b.readingMinutes,
        context: CONTEXT.flatMap(([label, key]) => {
          const c = b.context[key];
          return c ? [{ label, text: c.text, certainty: c.certainty }] : [];
        }),
        ideas: visibleIdeas(b.id).map((i) => ({ id: i.id, title: i.title })),
      },
    };
  });
  const groups: ShelfGroup[] = GENRES.map((genre) => ({
    genre,
    label: GENRE_LABEL[genre],
    books: shelf.filter((s) => canonGenre(s.osis) === genre),
  }));

  return (
    <div className="pb-16">
      <header className="max-w-2xl py-6">
        <h1 className="type-headline-l">Read</h1>
        <p className="mt-3 type-lead text-ink-muted">
          The whole Bible on one shelf. Take a book down to see who wrote it,
          when and where, the oldest copies we have, and its big ideas.
        </p>
      </header>
      <Bookshelf groups={groups} />
    </div>
  );
}
