/**
 * The Path's front door: each session is a stop, and its cards are the
 * questions in its checks. A card is collected while its latest answer is
 * right (misses can be answered again, so nothing is lost for good).
 *
 * The rules (recorded in docs/DECISIONS.md):
 *  - The first stop is always open. Every other stop opens once the stop
 *    before it has at least 80% of its cards (PASS_SHARE, rounded up), or as
 *    soon as anything has been done at the stop itself (a card or a read), so
 *    work done elsewhere on Myrtle is never locked away.
 *  - An Explorer finds every stop open (docs/plans/modes-and-journal.md:
 *    "Nothing is locked"); the rule above is a Scholar's. Either way a stop
 *    is reached by that rule, which the road's walked line follows.
 *  - A stop is mastered when every one of its cards is collected.
 *  - The current stop is the first open stop not mastered, else the last stop.
 *
 * Pure: the page passes the reader's latest answers and reads.
 */
import { PASS_SHARE, questionKey } from "./rules";
import type { AnswerRecord } from "./model";

/** What the rules need about a stop: its question keys and ideas. */
export type StopKeys = {
  id: string;
  /** questionKey(quiz, q) for every question in the stop's checks. */
  cards: string[];
  ideas: string[];
};

export type StopState = {
  id: string;
  collected: number;
  total: number;
  /** Cards needed to open the next stop. */
  toOpenNext: number;
  /** Open to walk: always for an Explorer, else once reached. */
  open: boolean;
  /** Reached in order: the first stop, one worked on, or the one after a
   * finished stop (a Scholar's rule for open). */
  reached: boolean;
  mastered: boolean;
};

/** Cards a stop needs before the next one opens: 80%, rounded up. */
export const cardsToPass = (total: number) => Math.ceil(total * PASS_SHARE);

export function stopStates(
  stops: StopKeys[],
  latest: Map<string, Pick<AnswerRecord, "correct">>,
  read: Set<string>,
  /** Steps stamped (finished, lib/progress/path.ts). Given, a stop opens once
   * the stop before it is stamped and is mastered once it is stamped itself,
   * in place of counting cards (Rob, 2026-12-13). */
  stamped?: Set<string>,
  /** The reader's mode: an Explorer's stops are all open (explorer-stops-open). */
  mode: "explorer" | "scholar" = "scholar",
): { stops: StopState[]; current: number } {
  const out: StopState[] = [];
  stops.forEach((s, i) => {
    const collected = s.cards.filter((k) => latest.get(k)?.correct).length;
    const total = s.cards.length;
    const prev = out[i - 1];
    const touched =
      collected > 0 ||
      s.ideas.some((id) => read.has(id)) ||
      s.cards.some((k) => latest.has(k));
    const reached =
      i === 0 ||
      touched ||
      (prev !== undefined &&
        (stamped
          ? stamped.has(prev.id)
          : prev.collected >= cardsToPass(prev.total)));
    out.push({
      id: s.id,
      collected,
      total,
      toOpenNext: Math.max(0, cardsToPass(total) - collected),
      open: reached || mode === "explorer",
      reached,
      mastered: stamped ? stamped.has(s.id) : total > 0 && collected === total,
    });
  });
  const first = out.findIndex((s) => s.open && !s.mastered);
  return { stops: out, current: first === -1 ? out.length - 1 : first };
}

/**
 * The last stop of the unbroken run reached from the first: where the road's
 * walked line ends. A stop worked on further along, past stops not reached,
 * doesn't carry the line through them.
 */
export function walkedTo(stops: Array<Pick<StopState, "reached">>) {
  const gap = stops.findIndex((s) => !s.reached);
  return gap === -1 ? Math.max(0, stops.length - 1) : Math.max(0, gap - 1);
}

/** questionKey for every question of the given quizzes. */
export const stopCards = (
  quizzes: Array<{ id: string; questions: Array<{ id: string }> }>,
) => quizzes.flatMap((z) => z.questions.map((q) => questionKey(z.id, q.id)));
