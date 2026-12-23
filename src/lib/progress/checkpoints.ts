/**
 * Whether a Path stop shows its questions (narration-quiz-invite, Rob,
 * 2026-12-22). A reader who has chosen to explore is not reminded of them:
 * the stop's checkpoint parts drop out of its parts list and bar. A Scholar
 * keeps them, and so does a reader with no mode chosen yet, who is offered
 * the choice at the first one.
 */
import type { ProgressState } from "./model";

/** No mode chosen yet: the first checkpoint offers the choice. */
export const modeUnset = (state: Pick<ProgressState, "mode">) =>
  state.mode === null;

/** Checkpoint parts (check-N) show unless the reader chose to explore. */
export const showsCheckpoints = (state: Pick<ProgressState, "mode">) =>
  state.mode?.mode !== "explorer";

/** The steps a reader's mode leaves in: Go further and the rest stay. */
export function stepsForMode<S extends { id: string }>(
  steps: S[],
  state: Pick<ProgressState, "mode"> | null,
): S[] {
  return state && !showsCheckpoints(state)
    ? steps.filter((s) => !s.id.startsWith("check-"))
    : steps;
}
