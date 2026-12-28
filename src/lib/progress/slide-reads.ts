/**
 * A slide's read mark (stamp-needs-every-slide-read, Rob, 2026-12-25:
 * "skipping from the first slide to the end slide should not earn a stamp,
 * the reader should have to earn a 'read' tag on all the slides for their
 * chosen mode to earn the stamp").
 *
 * The rules (recorded in docs/DECISIONS.md):
 *  - A slide is read once it has been on screen long enough to read
 *    (readDwellMs, from its words), or for a slide of questions, once its
 *    questions are answered. While the narrator reads the stop aloud, a
 *    slide it shows counts after NARRATED_MS: the voice set the pace.
 *  - The mark is a `seen` key (slideReadKey), so it syncs and merges as the
 *    celebrations do, and is never taken away.
 *  - The slides a stop asks for are every slide of every step before its
 *    Reflect, in the steps the reader's mode shows (an Explorer's have no
 *    checks; a Review not due is left out). Reflect itself and what follows
 *    it are not asked for.
 *  - The ink stamp (lib/progress/path.ts, stopFinishedKey) is given on
 *    the stamp slide, after Reflect, once every slide asked for is read. A
 *    stop already stamped keeps its stamp. Skipping ahead is never stopped.
 *
 * Pure: session-steps passes the steps and the reader's `seen` marks.
 */

/** The `seen` key that a slide was read: a stop's (owner its id, step a
 * step's id), or a key idea deck's page (owner the idea; lib/idea-deck.ts). */
export const slideReadKey = (owner: string, step: string, n: number) =>
  `slide:${owner}:${step}:${n}`;

/** A narrated slide counts after this long on screen. */
export const NARRATED_MS = 1500;

/**
 * How long a slide must stay on screen to count as read: a fast reader's
 * pace (about 750 words a minute), never under 2 seconds nor over 12.
 */
export function readDwellMs(words: number): number {
  return Math.min(12_000, Math.max(2_000, Math.round(words * 80)));
}

/** Words in a piece of text, for readDwellMs. */
export const wordCount = (text: string) =>
  text.split(/\s+/).filter((w) => /\w/.test(w)).length;

/** The step a stop's stamp is given on, after its Reflect. */
export const STAMP_STEP = "stamp";

/**
 * How many of a stop's steps, from the first, its stamp asks for: every one
 * before Reflect. With no Reflect in the list, none.
 */
export const stepsBeforeStamp = (steps: { id: string }[]) =>
  Math.max(
    0,
    steps.findIndex((s) => s.id === "reflect"),
  );
