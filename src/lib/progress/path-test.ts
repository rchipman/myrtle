/**
 * The path test and the passport's seal (Rob, 2026-12-13), the book test's
 * twin (chapters.ts):
 *
 *  - Only a Scholar sits it, and it opens once the passport is gilt (every
 *    step's gilt stamp, earned by answering its questions). An Explorer's
 *    passport of ink stamps is a finished journey with no test.
 *  - A sitting draws afresh from the cards along the path, about two per
 *    step (5 to 25), spread from the first step to the last. It is kept as
 *    a milestone "pathtest:<path>" whose shown and missed are the cards'
 *    ideas, so the sitting also counts toward each card's strength.
 *  - The seal's tier: the lower of the path's card questions right (latest
 *    answers, inside the path) and the best sitting, at 80% bronze, 90%
 *    silver, 100% gold.
 *
 * Pure.
 */
import {
  drawBookTest,
  tierFor,
  type BookmarkTier,
  type ChapterQuizRef,
} from "./chapters";
import { sessionSide, type ProgressState } from "./model";
import { pathProgress, type PathInfo } from "./path";
import { latestAnswers, questionKey, readerMode } from "./rules";

export const pathTestId = (path: string) => `pathtest:${path}`;

/** How many questions a path test asks: about two per step, 5 to 25. */
export const pathTestSize = (steps: number, pool: number) =>
  Math.min(pool, Math.max(5, Math.min(25, steps * 2)));

/** One ref per card, numbered by its step (1-based), in path order. */
export function pathTestRefs(path: PathInfo): ChapterQuizRef[] {
  return path.sessions.flatMap((s, i) =>
    s.cards.map((c) => ({
      chapter: i + 1,
      quiz: c.quiz,
      questions: c.questions,
    })),
  );
}

export type PathTestItem = {
  step: number;
  idea: string;
  quiz: string;
  q: string;
};

/** A sitting: the same seed always draws the same questions. */
export function drawPathTest(path: PathInfo, seed: string): PathTestItem[] {
  const refs = pathTestRefs(path);
  const ideaOf = new Map(
    path.sessions.flatMap((s) => s.cards.map((c) => [c.quiz, c.idea])),
  );
  const steps = path.sessions.filter((s) => s.cards.length > 0).length;
  const pool = refs.reduce((n, r) => n + r.questions.length, 0);
  return drawBookTest(refs, seed, pathTestSize(steps, pool)).map((d) => ({
    step: d.chapter,
    idea: ideaOf.get(d.quiz)!,
    quiz: d.quiz,
    q: d.q,
  }));
}

/** The best sitting so far, if any. */
export function bestPathTest(state: ProgressState, path: string) {
  const id = pathTestId(path);
  let best: { right: number; total: number; share: number } | null = null;
  for (const m of state.milestones) {
    if (m.milestone !== id) continue;
    const share = m.right / m.total;
    if (!best || share > best.share)
      best = { right: m.right, total: m.total, share };
  }
  return best;
}

export type PathTestStanding = {
  scholar: boolean;
  /** Every step stamped in ink. */
  finished: boolean;
  /** Every step gilt: its questions answered. */
  gilded: boolean;
  /** The path's card questions, answered inside the path. */
  questions: { answered: number; right: number; total: number };
  /** A Scholar with a full passport: the test is open. */
  open: boolean;
  best: ReturnType<typeof bestPathTest>;
  /** The seal, for a Scholar only. */
  tier: BookmarkTier | null;
};

export function pathTestStanding(
  state: ProgressState,
  path: PathInfo,
): PathTestStanding {
  const scholar = readerMode(state) === "scholar";
  const walked = pathProgress(state, path);
  const { finished, gilded } = walked;
  const latest = latestAnswers(sessionSide(state).answers);
  let answered = 0;
  let right = 0;
  let total = 0;
  for (const s of path.sessions)
    for (const c of s.cards)
      for (const q of c.questions) {
        total++;
        const a = latest.get(questionKey(c.quiz, q));
        if (!a) continue;
        answered++;
        if (a.correct) right++;
      }
  const best = bestPathTest(state, path.id);
  return {
    scholar,
    finished,
    gilded,
    questions: { answered, right, total },
    open: scholar && gilded && total > 0,
    best,
    tier:
      scholar && gilded && best && total > 0
        ? tierFor(right / total, best.share)
        : null,
  };
}
