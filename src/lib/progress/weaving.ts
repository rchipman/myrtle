/**
 * Where the reader stands on a deep dive's weaving (dive-folio-look). A
 * sitting is finished when every question in it has an answer; each one
 * weaves its band, finishing every sitting takes the cloth off the loom with
 * gold thread, and every question right (the latest answer counts) sews on
 * the gold diamond, which is the dive's journey award (rules.ts,
 * deep-dive-complete).
 */
import type { ProgressState } from "./model";
import { quizScore } from "./rules";

/** What the weaving needs of a dive: its quiz and each sitting's questions. */
export type WeavingSittings = {
  quiz: string;
  sittings: Array<{ id: string; questions: string[] }>;
};

export type WeavingStanding = {
  /** Each sitting, finished or not, in order. */
  finished: boolean[];
  done: number;
  total: number;
  /** Every sitting finished: off the loom, its thread gold. */
  offLoom: boolean;
  /** Every question right: the gold diamond is sewn on. */
  diamond: boolean;
  /** Any question answered at all, finished sitting or not. */
  begun: boolean;
  /** The id of the first sitting not yet finished. */
  next?: string;
};

export function weavingStanding(
  state: ProgressState,
  dive: WeavingSittings,
): WeavingStanding {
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
  return {
    finished,
    done,
    total,
    offLoom: total > 0 && done === total,
    diamond: all.total > 0 && all.correct === all.total,
    begun: all.answered > 0,
    next: dive.sittings[finished.indexOf(false)]?.id,
  };
}
