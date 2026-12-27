import type { Timed } from "@/lib/content/stop-narration";

/** One voiced line, its words timed. */
export type Clip = { src: string; ms: number; text: string; words?: Timed[] };

/** What the narrator says over a page's questions (questions-read-aloud). */
export type QuestionVoices = {
  /** By `<quiz>/<question>`: the question with its choices, and its why. */
  asked: Record<string, { ask: Clip; why: Clip }>;
  /** By their place in the pools (lib/quiz-lines), null where not voiced. */
  nudges: (Clip | null)[];
  right: (Clip | null)[];
  /** By `<n>-of-<m>`: "Question 1 of 3." */
  counts: Record<string, Clip>;
};
