/**
 * Which parts of the Bible make an era's "How it unfolds" timeline, and in
 * what order (era-timeline-prophets; Rob, 2026-12-20: the Exile told in two
 * rows "feels inadequate"). The story books' parts (law, history, the
 * gospels and Acts) are always on it; a prophet's or a writing's part joins
 * when its arc says `story: true`, because it narrates events of the era
 * (Jeremiah 34-45, the siege and the fall). Rows sort by each arc's `when`,
 * not by canon order; parts told in the same year keep canon order. Pure, so
 * the era page and validate share it.
 */
import { canonGenre } from "./read";

/** The fields of a book's arc that the timeline reads. */
export type TimelineArc = { story?: boolean; when?: number };

/** Story genres: every part of these books is on its era's timeline. */
const TOLD = new Set(["law", "history", "gospels-acts"]);

/** True when the book's genre tells the story, part by part. */
export function storyBook(osis: string) {
  return TOLD.has(canonGenre(osis));
}

/** True when this part belongs on its era's timeline. */
export function onTimeline(osis: string, arc: TimelineArc) {
  return storyBook(osis) || arc.story === true;
}

/**
 * Rows in time order by `when`. The sort is stable, so parts with the same
 * year (or none, as in Creation) keep the order they came in: canon order.
 */
export function byWhen<T>(rows: T[], when: (row: T) => number | undefined) {
  return [...rows].sort(
    (a, b) =>
      (when(a) ?? Number.POSITIVE_INFINITY) -
      (when(b) ?? Number.POSITIVE_INFINITY),
  );
}
