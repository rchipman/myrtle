/**
 * Where the reader stands on a deep dive's folio (dive-folio-award). A
 * sitting is finished when every question in it has an answer; each one
 * draws a side of the border, finishing every sitting gilds it, and every
 * question right (the latest answer counts) fills the diamond, which is the
 * dive's journey award (rules.ts, deep-dive-complete).
 */
import type { ProgressState } from "./model";
import { quizScore } from "./rules";

/** What the folio needs of a dive: its quiz and each sitting's questions. */
export type FolioSittings = {
  quiz: string;
  sittings: Array<{ id: string; questions: string[] }>;
};

export type FolioStanding = {
  /** Each sitting, finished or not, in order. */
  finished: boolean[];
  done: number;
  total: number;
  /** Sides of the border drawn, 0 to 4. */
  sides: number;
  /** Every sitting finished: the border is gilt. */
  gilt: boolean;
  /** Every question right: the diamond is gilt. */
  diamond: boolean;
  /** Any question answered at all, finished sitting or not. */
  begun: boolean;
  /** The id of the first sitting not yet finished. */
  next?: string;
};

export function folioStanding(
  state: ProgressState,
  dive: FolioSittings,
): FolioStanding {
  const finished = dive.sittings.map((s) => {
    const sc = quizScore(state, dive.quiz, s.questions);
    return sc.answered === sc.total;
  });
  const all = quizScore(
    state,
    dive.quiz,
    dive.sittings.flatMap((s) => s.questions),
  );
  const done = finished.filter(Boolean).length;
  const total = finished.length;
  const gilt = total > 0 && done === total;
  return {
    finished,
    done,
    total,
    // four sides however many sittings: the last side waits for the last one
    sides: gilt ? 4 : total ? Math.min(3, Math.round((4 * done) / total)) : 0,
    gilt,
    diamond: all.total > 0 && all.correct === all.total,
    begun: all.answered > 0,
    next: dive.sittings[finished.indexOf(false)]?.id,
  };
}
