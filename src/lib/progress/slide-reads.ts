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
 * step's id), or a key idea deck's page (owner the idea, step "page"). */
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

export type SlideStep = {
  id: string;
  /** How many slides the step holds (one unless it is a deck). */
  slides: number;
  /** Each slide's name, where the step is a deck. */
  names?: string[] | null;
  /** The step's own name, for a step of one slide. */
  label: string;
};

export type UnreadSlide = {
  /** Index of the step in the list given. */
  step: number;
  /** The slide in the step, from 0. */
  slide: number;
  /** Its name in the parts list: the slide's, else its step's. */
  name: string;
};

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

/**
 * The pages of a key idea's deck without a read mark, in order
 * (idea-card-needs-every-card-read). `owner` is the idea's id. A Path stop's
 * are named line by line as its parts list names them (stop-parts.tsx,
 * unreadLines).
 */
export function unreadIn(
  owner: string,
  steps: SlideStep[],
  seen: Record<string, number>,
): UnreadSlide[] {
  return steps.flatMap((s, step) =>
    Array.from({ length: Math.max(1, s.slides) }, (_, slide) => slide)
      .filter((slide) => !Object.hasOwn(seen, slideReadKey(owner, s.id, slide)))
      .map((slide) => ({
        step,
        slide,
        name: s.names?.[slide] || s.label,
      })),
  );
}
