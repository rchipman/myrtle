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
  parseReflectionKey,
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
  const parts: BookPart[] = data.awards.flatMap((a) =>
    a.rule.type === "bible-arc" && a.rule.book === book
      ? [{ title: a.title, from: a.rule.from, to: a.rule.to }]
      : [],
  );
  const reflectedOn = chaptersReflected(state, book, info.chapters, parts);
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
 * the whole book ("book-ruth"), never per chapter, so a chapter takes its
 * arc's: the arc starting at or before it, from the book's parts and from
 * the arcs the reader has written under (guided sets can start arcs no part
 * names). A chapter past a part's end, or in a book with no arcs, takes the
 * book's own closing reflection.
 */
export function chaptersReflected(
  state: ProgressState,
  book: string,
  chapters: number,
  parts: BookPart[],
): (chapter: number) => boolean {
  const notes = reflectedSessions(state);
  const ends = new Map(parts.map((p) => [p.from, p.to]));
  const starts = new Set(parts.map((p) => p.from));
  for (const key of notes) {
    const r = parseReflectionKey(key);
    if (r?.book === book && r.from) starts.add(r.from);
  }
  const sorted = [...starts].filter((f) => f <= chapters).sort((a, b) => b - a);
  const whole = wroteUnder(notes, bookReflectionKey(book));
  return (c) => {
    const from = sorted.find((f) => f <= c);
    const to = from === undefined ? undefined : ends.get(from);
    if (from === undefined || (to !== undefined && c > to)) return whole;
    return wroteUnder(notes, arcReflectionKey(book, from));
  };
}
