/**
 * A book of the Bible as its open book shows it: the cover, a line for each
 * chapter (read, its quiz answers, reflected on) and its parts. One builder for the
 * books shelf and the book's celebration.
 */
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { canonGenre } from "@/lib/content/read";
import type { Award } from "@/lib/content/schema";
import { passedChapters } from "@/lib/progress/chapters";
import type { JourneyData } from "@/lib/progress/hooks";
import { bookSide, type ProgressState } from "@/lib/progress/model";
import {
  arcReflectionKey,
  bookReflectionKey,
  latestAnswers,
  questionKey,
  reflectedSessions,
  wroteUnder,
} from "@/lib/progress/rules";
import type { EraId } from "@/lib/story";
import type { BookPart, ChapterLine } from "./book-open";
import type { CoverBook } from "./journey-row";

const INFO = new Map(BOOKS.map((b) => [bookSlug(b), b]));

export function bookPages(
  state: ProgressState,
  data: Pick<JourneyData, "catalog" | "awards" | "bookEras" | "reflectArcs">,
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
  const parts: BookPart[] = data.awards.flatMap((a) =>
    a.rule.type === "bible-arc" && a.rule.book === book
      ? [{ title: a.title, from: a.rule.from, to: a.rule.to }]
      : [],
  );
  const reflectedOn = chaptersReflected(
    state,
    book,
    parts,
    data.reflectArcs?.[book],
  );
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
        reflected: reflectedOn(n),
      };
    },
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

/**
 * Whether a chapter has been reflected on (book-progress-button, Rob
 * 2026-12-16). Reflections are written per arc ("book-genesis-12") or for
 * the whole book ("book-ruth"), never per chapter, so a chapter takes the
 * reflection of the arc it is in, keyed as the chapter reader keys it: the
 * book's parts (its arc awards), and guided arcs, which join the part that
 * ends on the same chapter. A chapter in no arc takes the book's own
 * closing reflection.
 */
export function chaptersReflected(
  state: ProgressState,
  book: string,
  parts: Array<{ from: number; to: number }>,
  guided: Array<{ from: number; to: number }> = [],
): (chapter: number) => boolean {
  const notes = reflectedSessions(state);
  const arcs = [
    ...parts,
    ...guided.filter((g) => !parts.some((p) => p.to === g.to)),
  ].sort((a, b) => b.from - a.from);
  const whole = wroteUnder(notes, bookReflectionKey(book));
  return (c) => {
    const arc = arcs.find((a) => a.from <= c && c <= a.to);
    return arc ? wroteUnder(notes, arcReflectionKey(book, arc.from)) : whole;
  };
}
