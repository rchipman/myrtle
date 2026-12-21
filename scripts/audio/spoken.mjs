// What the narrator is sent for a line of page text (narrate.mjs): the
// page keeps its own form, the voice gets words it can't misread.

/**
 * Markdown and bracketed references out, and for the ear (narration-all-
 * paths): a king's numeral (Jeroboam II), a numbered book (2 Kings), a
 * chapter and verse not in brackets (Amos 5:24), Jr. and St.
 */
export function spoken(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\s*\([^)]*\d+:\d+[^)]*\)/g, "")
    .replace(REGNAL, (_, name, n) => `${name} the ${ORDINAL[n]}`)
    .replace(
      NUMBERED_BOOK,
      (_, n, book) => `${["First", "Second", "Third"][n - 1]} ${book}`,
    )
    .replace(BARE_REF, (_, c, v, c2, v2) =>
      c2
        ? `chapter ${c}, verse ${v} to chapter ${c2}, verse ${v2}`
        : v2
          ? `chapter ${c}, verses ${v} to ${v2}`
          : `chapter ${c}, verse ${v}`,
    )
    .replace(/\bJr\./g, "Junior")
    .replace(/\bSt\. (?=[A-Z])/g, "Saint ")
    .replace(/\s+/g, " ")
    .trim();
}

const ORDINAL = {
  I: "First",
  II: "Second",
  III: "Third",
  IV: "Fourth",
  V: "Fifth",
  VI: "Sixth",
  VII: "Seventh",
  VIII: "Eighth",
};
// II and up are never words; I and V only where no word could be (Then I
// went, but Xerxes I, who)
const REGNAL =
  /\b([A-Z][a-z]+) (VIII|VII|VI|IV|III|II\b|(?:I|V)(?=,\s+(?:who|king|son)\b|\s+(?:of|ruled)\b|\)))/g;
const NUMBERED_BOOK =
  /\b([123]) (Samuel|Kings|Chronicles|Corinthians|Thessalonians|Timothy|Peter|John|Maccabees|Esdras)\b/g;
// 5:24, 5:24-27, or across chapters 7:53-8:11
const BARE_REF = /\b(\d+):(\d+)(?:[-–](?:(\d+):)?(\d+))?\b/g;

/**
 * What the voice may still say wrong once `spoken` has done its part, as
 * `narrate.mjs lines` lists it: an abbreviation it doesn't expand.
 */
export function misread(text) {
  return [...text.matchAll(/\b(?:Sr|Mt|Dr|etc|vs|ca|e\.g|i\.e)\./g)].map(
    (m) => m[0],
  );
}
