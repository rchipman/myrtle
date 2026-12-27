/**
 * The narrator's lines every question shares (content/quiz-lines.json,
 * questions-read-aloud): a miss's nudges, which never say the answer, and a
 * right answer's warm words. Shown whether or not they are heard.
 */
import lines from "../../content/quiz-lines.json";

export const NUDGES: string[] = lines.nudges;
export const RIGHT: string[] = lines.right;

/** The heading over every nudge. */
export const NOT_QUITE = "Not quite.";

/** A line of the pool to say next, never the one just said. */
export function another(pool: string[], last?: number) {
  const n = pool.length;
  if (last === undefined || n < 2) return Math.floor(Math.random() * n);
  return (last + 1 + Math.floor(Math.random() * (n - 1))) % n;
}

let lastNudge: number | undefined;
let lastRight: number | undefined;
/** The next nudge and the next warm words, by their place in the pool. */
export const nextNudge = () => (lastNudge = another(NUDGES, lastNudge));
export const nextRight = () => (lastRight = another(RIGHT, lastRight));
