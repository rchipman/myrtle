/**
 * Straight apostrophes in stored prose, curled for the page
 * (design-review-rule-breaks). One character for one character, so any offset
 * into the text (a clip's word timings) still holds, and the content files
 * and the narration's own text stay as they are written.
 *
 * An apostrophe that opens a quotation (at the start, or after a space, a
 * dash or an opening mark) turns to ‘; any other is an apostrophe or a
 * closing quote, ’. One before a digit is a year with its century dropped
 * (’70s), never an opening quote.
 */
export const curl = (text: string): string =>
  text.replace(/(^|[\s([{“‘"—–*])'(?=[^\s\d])/gu, "$1‘").replaceAll("'", "’");

type ClaimText = { text: string; positions: { label: string; text: string }[] };

/** A claim's words curled: its line and each position's label and view. */
export const curlClaim = <C extends ClaimText>(c: C): C => ({
  ...c,
  text: curl(c.text),
  positions: c.positions.map((p) => ({
    ...p,
    label: curl(p.label),
    text: curl(p.text),
  })),
});
