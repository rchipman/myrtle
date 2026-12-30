/**
 * Where a quoted passage names itself (quote-reference-above; Rob,
 * 2026-12-29: "for long verses or many verses, it should able to be
 * displayed above instead of below"). A short quote is read at a glance, so
 * its reference stays under it; a long one, or one of several, says which
 * passage it is before the reader starts.
 */
export type QuoteCaption = "above" | "below";

/** This many verses in one passage names it above. */
export const LONG_VERSES = 3;
/** So does a passage of fewer verses with more words than this. */
export const LONG_WORDS = 60;

/**
 * The placement for passages shown together. Judged on the quote as given,
 * never on the translation the reader has switched to, so the row stays put
 * when they flip BSB and KJV.
 */
export function quoteCaption(
  shown: ReadonlyArray<{ text: string; numbers?: readonly unknown[] }>,
): QuoteCaption {
  if (shown.length > 1) return "above";
  return shown.some(
    (q) =>
      // a single verse carries no numbers (verseNumbers)
      (q.numbers?.length ?? 1) >= LONG_VERSES ||
      (q.text.match(/\S+/g)?.length ?? 0) > LONG_WORDS,
  )
    ? "above"
    : "below";
}
