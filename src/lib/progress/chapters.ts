/**
 * Chapter quizzes, the book test and the tiered bookmark.
 *
 *  - A chapter quiz is passed once every one of its questions has been right
 *    at the same time (the card rule): later misses never take it away.
 *  - The book test opens once every chapter quiz question has an answer. A
 *    sitting draws afresh from the chapter quizzes, spread across the book
 *    (drawBookTest), and is kept as a milestone record "test:<book>" with
 *    the chapters it showed and missed ("c3"), so the score lasts though the
 *    next sitting asks different questions.
 *  - The bookmark tier (Rob, 2026-12-06): 80% of the chapter questions right
 *    (latest answers) and 80% or more on the test earns bronze, 90% silver,
 *    100% gold. The lower of the two decides.
 */
import { bookSide, type ProgressState } from "./model";
import { seeded } from "./milestone-review";
import { latestAnswers, questionKey } from "./rules";

export type ChapterQuizRef = {
  chapter: number;
  quiz: string;
  questions: string[];
};

import type { Tier } from "@/lib/tiers";
export type BookmarkTier = Tier;

export const TIERS: Array<{ tier: BookmarkTier; share: number }> = [
  { tier: "gold", share: 1 },
  { tier: "silver", share: 0.9 },
  { tier: "bronze", share: 0.8 },
];

export const TIER_LABEL: Record<BookmarkTier, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
};

export const bookTestId = (book: string) => `test:${book}`;
export const chapterMark = (chapter: number) => `c${chapter}`;

/** Chapters whose quiz has been passed, with when. */
export function passedChapters(
  state: ProgressState,
  chapters: ChapterQuizRef[],
): Map<number, number> {
  state = bookSide(state);
  const byKey = new Map<string, ChapterQuizRef>();
  for (const c of chapters)
    for (const q of c.questions) byKey.set(questionKey(c.quiz, q), c);
  const right = new Set<string>();
  const passed = new Map<number, number>();
  for (const a of [...state.answers].sort((x, y) => x.at - y.at)) {
    const k = questionKey(a.quiz, a.q);
    const c = byKey.get(k);
    if (!c) continue;
    if (a.correct) right.add(k);
    else right.delete(k);
    if (
      a.correct &&
      !passed.has(c.chapter) &&
      c.questions.every((q) => right.has(questionKey(c.quiz, q)))
    )
      passed.set(c.chapter, a.at);
  }
  return passed;
}

/** The book's chapter questions: answered, and right on the latest answer. */
export function chapterQuestions(
  state: ProgressState,
  chapters: ChapterQuizRef[],
) {
  state = bookSide(state);
  const latest = latestAnswers(state.answers);
  let answered = 0;
  let right = 0;
  let total = 0;
  for (const c of chapters)
    for (const q of c.questions) {
      total++;
      const a = latest.get(questionKey(c.quiz, q));
      if (!a) continue;
      answered++;
      if (a.correct) right++;
    }
  return { answered, right, total };
}

/** How many questions a book test asks: about one per three chapters, 5 to 15. */
export const testSize = (chapters: number, pool: number) =>
  Math.min(pool, Math.max(5, Math.min(15, Math.round(chapters / 3))));

/**
 * A book test: the book's chapters split into `size` runs in order, one
 * question from a random chapter of each run, so every part of the book is
 * asked about. When there are fewer chapters than questions, the rest come
 * from chapters not yet used. The same seed always draws the same test.
 */
export function drawBookTest(
  chapters: ChapterQuizRef[],
  seed: string,
  /** How many to ask; the book test's own size when left out (the path test sets it). */
  ask?: number,
): Array<{ chapter: number; quiz: string; q: string }> {
  const rand = seeded(seed);
  const pick = <T>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
  const pool = chapters.filter((c) => c.questions.length > 0);
  const total = pool.reduce((n, c) => n + c.questions.length, 0);
  const size = Math.min(total, ask ?? testSize(pool.length, total));
  const out: Array<{ chapter: number; quiz: string; q: string }> = [];
  const used = new Set<string>();
  const take = (c: ChapterQuizRef) => {
    const left = c.questions.filter((q) => !used.has(questionKey(c.quiz, q)));
    if (left.length === 0) return false;
    const q = pick(left);
    used.add(questionKey(c.quiz, q));
    out.push({ chapter: c.chapter, quiz: c.quiz, q });
    return true;
  };
  const runs = Math.min(size, pool.length);
  for (let i = 0; i < runs; i++) {
    const run = pool.slice(
      Math.floor((i * pool.length) / runs),
      Math.floor(((i + 1) * pool.length) / runs),
    );
    take(pick(run));
  }
  while (out.length < size) {
    const left = pool.filter((c) =>
      c.questions.some((q) => !used.has(questionKey(c.quiz, q))),
    );
    if (left.length === 0) break;
    take(pick(left));
  }
  return out.sort((a, b) => a.chapter - b.chapter);
}

/** The best sitting so far of the test kept under a milestone id, if any. */
export function bestSitting(state: ProgressState, id: string) {
  let best: { right: number; total: number; share: number } | null = null;
  for (const m of state.milestones) {
    if (m.milestone !== id) continue;
    const share = m.right / m.total;
    if (!best || share > best.share)
      best = { right: m.right, total: m.total, share };
  }
  return best;
}

/** The tier both shares reach, if any. */
export function tierFor(
  questionShare: number,
  testShare: number,
): BookmarkTier | null {
  const low = Math.min(questionShare, testShare);
  return TIERS.find((t) => low >= t.share)?.tier ?? null;
}

/** Tiers in order, for telling whether a sitting raised one: none is 0, gold highest. */
export const tierRank = (t: BookmarkTier | null) =>
  t ? TIERS.length - TIERS.findIndex((x) => x.tier === t) : 0;

export type BookTestStanding = {
  /** Chapters with a quiz, and how many of them are passed. */
  chapters: number;
  chaptersPassed: number;
  questions: { answered: number; right: number; total: number };
  /** Every chapter question answered: the test is open. */
  open: boolean;
  best: ReturnType<typeof bestSitting>;
  tier: BookmarkTier | null;
};

export function bookTestStanding(
  state: ProgressState,
  book: string,
  chapters: ChapterQuizRef[],
): BookTestStanding {
  const questions = chapterQuestions(state, chapters);
  const best = bestSitting(state, bookTestId(book));
  return {
    chapters: chapters.length,
    chaptersPassed: passedChapters(state, chapters).size,
    questions,
    open: questions.total > 0 && questions.answered === questions.total,
    best,
    tier:
      best && questions.total > 0
        ? tierFor(questions.right / questions.total, best.share)
        : null,
  };
}
