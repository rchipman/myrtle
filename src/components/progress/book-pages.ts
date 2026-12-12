/**
 * A book of the Bible as its open book shows it: the cover, a line for each
 * chapter (read, and its quiz answers) and its parts. One builder for the
 * books shelf and the book's celebration.
 */
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { canonGenre } from "@/lib/content/read";
import type { Award } from "@/lib/content/schema";
import { passedChapters } from "@/lib/progress/chapters";
import type { JourneyData } from "@/lib/progress/hooks";
import { bookSide, type ProgressState } from "@/lib/progress/model";
import { latestAnswers, questionKey } from "@/lib/progress/rules";
import type { EraId } from "@/lib/story";
import type { BookPart, ChapterLine } from "./book-open";
import type { CoverBook } from "./journey-row";

const INFO = new Map(BOOKS.map((b) => [bookSlug(b), b]));

export function bookPages(
  state: ProgressState,
  data: Pick<JourneyData, "catalog" | "awards" | "bookEras">,
  book: string,
  read: Set<number> | undefined,
): {
  cover: CoverBook;
  chapters: ChapterLine[];
  parts: BookPart[];
  /** The book's own award (its stamp), for its title. */
  award?: Award;
} | null {
  const info = INFO.get(book);
  if (!info) return null;
  const quizzes = data.catalog.books.find((b) => b.id === book)?.chapters;
  const byChapter = new Map(quizzes?.map((c) => [c.chapter, c]));
  const latest = latestAnswers(bookSide(state).answers);
  const passed = quizzes
    ? passedChapters(state, quizzes)
    : new Map<number, number>();
  const chapters = Array.from(
    { length: info.chapters },
    (_, i): ChapterLine => {
      const n = i + 1;
      const q = byChapter.get(n);
      return {
        chapter: n,
        read: !!read?.has(n),
        quiz: q?.questions.map(
          (id) => latest.get(questionKey(q.quiz, id))?.correct ?? null,
        ),
        passed: passed.has(n),
      };
    },
  );
  const parts: BookPart[] = data.awards.flatMap((a) =>
    a.rule.type === "bible-arc" && a.rule.book === book
      ? [{ title: a.title, from: a.rule.from, to: a.rule.to }]
      : [],
  );
  return {
    cover: {
      osis: info.osis,
      name: info.name,
      era: data.bookEras?.[book] as EraId | undefined,
      genre: canonGenre(info.osis),
    },
    chapters,
    parts,
    award: data.awards.find(
      (a) => a.rule.type === "bible-book" && a.rule.book === book,
    ),
  };
}
