/**
 * A book's chapters, three marks each (book-progress-button; Rob,
 * 2026-12-15: "chapters have three possible states, read, quiz taken
 * (scholar levels), reflection given?"). What is stored, and how each mark
 * is read from it:
 *
 *  - read: the chapter's latest mark in the Bible reader (chaptersRead).
 *  - quiz: the chapter's own quiz (quizzes.json, one per chapter), taken once
 *    every question has an answer; its level is the share right on the
 *    latest answers, by the bookmark tiers (80, 90, 100%: bronze, silver,
 *    gold). Key-idea quizzes are not counted here: they belong to the deck.
 *  - reflected: reflections are written per arc ("book-genesis-12") and per
 *    book ("book-genesis"), not per chapter, so a chapter counts the note of
 *    the arc it sits in, or the book's own note when no arc covers it.
 */
import { TIERS, type BookmarkTier, type ChapterQuizRef } from "./chapters";
import { bookSide, type ProgressState } from "./model";
import {
  arcReflectionKey,
  bookReflectionKey,
  chaptersRead,
  latestAnswers,
  questionKey,
  reflectedSessions,
  wroteUnder,
} from "./rules";

export type ChapterQuizMark = {
  answered: number;
  right: number;
  total: number;
  /** Every question answered. */
  taken: boolean;
  /** The level the latest answers reach, once taken. */
  tier: BookmarkTier | null;
};

export type ChapterMarks = {
  chapter: number;
  read: boolean;
  /** Null when the chapter has no quiz yet. */
  quiz: ChapterQuizMark | null;
  reflected: boolean;
};

export type BookMarks = {
  chapters: ChapterMarks[];
  read: number;
  /** Chapters with a quiz, and how many of those are taken. */
  quizzes: number;
  quizzed: number;
  reflected: number;
};

/** The level a share of right answers reaches, if any. */
export const shareTier = (share: number): BookmarkTier | null =>
  TIERS.find((t) => share >= t.share)?.tier ?? null;

export function bookMarks(
  state: ProgressState,
  book: string,
  chapters: number,
  quizzes: ChapterQuizRef[],
  /** The book's reflection arcs, first chapter to last. */
  arcs: { from: number; to: number }[],
): BookMarks {
  const read = chaptersRead(state).get(book) ?? new Set<number>();
  const notes = reflectedSessions(state);
  const latest = latestAnswers(bookSide(state).answers);
  const byChapter = new Map(quizzes.map((q) => [q.chapter, q]));
  const bookNote = wroteUnder(notes, bookReflectionKey(book));

  const out: ChapterMarks[] = [];
  for (let c = 1; c <= chapters; c++) {
    const q = byChapter.get(c);
    let quiz: ChapterQuizMark | null = null;
    if (q && q.questions.length) {
      let answered = 0;
      let right = 0;
      for (const id of q.questions) {
        const a = latest.get(questionKey(q.quiz, id));
        if (!a) continue;
        answered++;
        if (a.correct) right++;
      }
      const total = q.questions.length;
      const taken = answered === total;
      quiz = {
        answered,
        right,
        total,
        taken,
        tier: taken ? shareTier(right / total) : null,
      };
    }
    const arc = arcs.find((a) => a.from <= c && c <= a.to);
    const reflected = arc
      ? wroteUnder(notes, arcReflectionKey(book, arc.from))
      : bookNote;
    out.push({ chapter: c, read: read.has(c), quiz, reflected });
  }
  return {
    chapters: out,
    read: out.filter((c) => c.read).length,
    quizzes: out.filter((c) => c.quiz).length,
    quizzed: out.filter((c) => c.quiz?.taken).length,
    reflected: out.filter((c) => c.reflected).length,
  };
}
