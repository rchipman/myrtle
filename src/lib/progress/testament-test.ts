/**
 * The testament tests (testament-tests), the book test's bigger twins
 * (chapters.ts), one for each testament:
 *
 *  - Only a Scholar sits one, and it opens once every book of the testament
 *    has its own seal. Once sat it stays open: a sitting's answers are chapter
 *    answers too, and one miss can take a short book's seal below its line,
 *    which must not shut the test the reader has just taken.
 *  - A sitting draws TESTAMENT_TEST_SIZE questions afresh from the testament's
 *    chapter quizzes, spread from its first book to its last. It is kept as a
 *    milestone "testamenttest:<testament>" whose shown and missed are the
 *    chapters' quiz ids.
 *  - Its tier: the lower of the testament's chapter questions right (latest
 *    answers) and the best sitting, at 80% bronze, 90% silver, 100% gold. The
 *    whole Bible has no test: it has a tier once both testaments do
 *    (bible-awards.ts).
 *
 * Pure.
 */
import { BOOKS, bookSlug, type Testament } from "@/lib/bible/books";
import {
  bestSitting,
  drawBookTest,
  tierFor,
  type BookmarkTier,
  type BookTestStanding,
  type ChapterQuizRef,
} from "./chapters";
import type { ProgressState } from "./model";
import { readerMode, type BibleBookProgress } from "./rules";

/** How many questions a testament test asks. */
export const TESTAMENT_TEST_SIZE = 25;

export const TESTAMENTS = ["OT", "NT"] as const satisfies readonly Testament[];

export const TESTAMENT_NAME: Record<Testament, string> = {
  OT: "Old Testament",
  NT: "New Testament",
};
export const TESTAMENT_SLUG = {
  OT: "old-testament",
  NT: "new-testament",
} as const satisfies Record<Testament, string>;

export const testamentTestId = (t: Testament) =>
  `testamenttest:${TESTAMENT_SLUG[t]}`;
export const testamentTestHref = (t: Testament) =>
  `/journey/awards/${TESTAMENT_SLUG[t]}/test`;

/** "New Testament test" for a testament test's milestone id, else null. */
export function testamentTestName(id: string) {
  const t = TESTAMENTS.find((x) => testamentTestId(x) === id);
  return t ? `${TESTAMENT_NAME[t]} test` : null;
}

/** A testament's books, in order. */
export const testamentBooks = (t: Testament) =>
  BOOKS.filter((b) => b.testament === t);

export type TestamentTestItem = {
  book: string;
  chapter: number;
  quiz: string;
  q: string;
};

/** A testament's chapter quizzes, in order. */
export type TestamentChapter = ChapterQuizRef & { book: string };

/** A sitting: the same seed always draws the same questions. */
export function drawTestamentTest(
  chapters: readonly TestamentChapter[],
  seed: string,
): TestamentTestItem[] {
  // numbered along the testament, so the draw spreads over it and keeps its order
  const refs = chapters.map((c, i) => ({ ...c, chapter: i + 1 }));
  return drawBookTest(refs, seed, TESTAMENT_TEST_SIZE).map((d) => {
    const { book, chapter } = chapters[d.chapter - 1];
    return { book, chapter, quiz: d.quiz, q: d.q };
  });
}

export type TestamentTestStanding = {
  scholar: boolean;
  /** Books with their own seal, of the testament's; `next` is the first without. */
  books: { sealed: number; total: number; next: string | null };
  /** The testament's chapter questions, by each one's latest answer. */
  questions: { answered: number; right: number; total: number };
  open: boolean;
  best: ReturnType<typeof bestSitting>;
  /** For a Scholar with every chapter of the testament read, as its award asks. */
  tier: BookmarkTier | null;
};

/** `tests` and `bible` are summarize's: each book's test, and its chapters read. */
export function testamentTestStanding(
  state: ProgressState,
  testament: Testament,
  tests: ReadonlyMap<string, BookTestStanding>,
  bible: readonly Pick<BibleBookProgress, "id" | "complete">[],
): TestamentTestStanding {
  const scholar = readerMode(state) === "scholar";
  const read = new Set(bible.filter((b) => b.complete).map((b) => b.id));
  const books = testamentBooks(testament).map(bookSlug);
  // a book's seal, as bookWon has it (won.ts)
  const sealed = (id: string) =>
    scholar && read.has(id) && !!tests.get(id)?.tier;
  const questions = { answered: 0, right: 0, total: 0 };
  for (const id of books) {
    const q = tests.get(id)?.questions;
    if (!q) continue;
    questions.answered += q.answered;
    questions.right += q.right;
    questions.total += q.total;
  }
  const best = bestSitting(state, testamentTestId(testament));
  const next = books.find((id) => !sealed(id)) ?? null;
  const open = scholar && questions.total > 0 && (!next || !!best);
  return {
    scholar,
    books: { sealed: books.filter(sealed).length, total: books.length, next },
    questions,
    open,
    best,
    tier:
      open && best && books.every((id) => read.has(id))
        ? tierFor(questions.right / questions.total, best.share)
        : null,
  };
}
