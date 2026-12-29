/**
 * Where the reader stands on a deep dive's weaving (dive-folio-look). A
 * sitting is finished when every question in it has an answer; each one
 * weaves its band, finishing every sitting takes the cloth off the loom with
 * gold thread, and every question right (the latest answer counts) sews on
 * the gold diamond, which is the dive's journey award (rules.ts,
 * deep-dive-complete).
 */
import type { ProgressState } from "./model";
import { quizScore, type Catalog } from "./rules";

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

/**
 * What of a weaving the reader has watched, in `seen`: a band once it has
 * been woven in on a loom they were looking at, and the whole, once it has
 * come off the loom before them (dive-weaving-moment).
 */
export const weavingKey = (dive: string, sitting?: string) =>
  sitting ? `weaving:${dive}:${sitting}` : `weaving:${dive}`;

/** The keys of all that is woven so far on one dive. */
export function wovenKeys(
  dive: { id: string; sittings: Array<{ id: string }> },
  standing: WeavingStanding,
): string[] {
  return [
    ...dive.sittings
      .filter((_, i) => standing.finished[i])
      .map((s) => weavingKey(dive.id, s.id)),
    ...(standing.offLoom ? [weavingKey(dive.id)] : []),
  ];
}

/** The keys of all that is woven so far on every dive, for progress that
 * arrives already celebrated (an import, a review state). */
export function allWovenKeys(state: ProgressState, catalog: Catalog): string[] {
  return (catalog.dives ?? []).flatMap(({ id, quiz, sittings }) =>
    sittings
      ? wovenKeys({ id, sittings }, weavingStanding(state, { quiz, sittings }))
      : [],
  );
}
