import { parseRef, verseKey } from "./bible/reference";

/** Whether every verse of one reference is in the other. */
function within(ref: string, whole: string) {
  const a = parseRef(ref);
  const b = parseRef(whole);
  if (!a || !b) return ref === whole;
  return a.ranges.every((r) =>
    b.ranges.some(
      (w) =>
        verseKey(w.start) <= verseKey(r.start) &&
        verseKey(r.end) <= verseKey(w.end),
    ),
  );
}

/**
 * An idea's verses for showing all together, on its page and on its deck's
 * verses page: a verse quoted alone and again inside a longer quote reads
 * once; the same words in two places (a refrain) stay.
 */
export function quotesTogether<
  Q extends { ref: string; translation: string; text: string },
>(quotes: Q[]): Q[] {
  return quotes.filter(
    (q, i) =>
      !quotes.some(
        (o, k) =>
          k !== i &&
          o.translation === q.translation &&
          within(q.ref, o.ref) &&
          o.text.includes(q.text) &&
          (o.text !== q.text || k < i),
      ),
  );
}
