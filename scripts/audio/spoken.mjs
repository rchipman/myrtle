// What the narrator is sent for a line of page text (narrate.mjs): the
// page keeps its own form, the voice gets words it can't misread.

/**
 * Markdown and bracketed references out, and for the ear (narration-all-
 * paths): a king's numeral (Jeroboam II), a numbered book (2 Kings), a
 * chapter and verse not in brackets (Amos 5:24), Jr. and St.
 */
export function spoken(text) {
  return (
    text
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/\s*\([^)]*\d+:\d+[^)]*\)/g, "")
      .replace(REGNAL, (_, name, n) => `${name} the ${ORDINAL[n]}`)
      .replace(
        NUMBERED_BOOK,
        (_, n, book) => `${["First", "Second", "Third"][n - 1]} ${book}`,
      )
      .replace(BARE_REF, (_, psalm, c, v, c2, v2) => {
        // a psalm is said by its number, not as a chapter (Psalm 76, verse 2)
        const at = psalm ? `${psalm}${c}` : `chapter ${c}`;
        return c2
          ? `${at}, verse ${v} to ${psalm ? "Psalm " : "chapter "}${c2}, verse ${v2}`
          : v2
            ? `${at}, verses ${v} to ${v2}`
            : `${at}, verse ${v}`;
      })
      // a distance the world paragraphs write short (narration-entity-
      // scripts): 30 km, 21 km (13 mi), 705 ft
      .replace(UNIT, (_, n, u) => `${n} ${(n === "1" ? UNIT_ONE : UNITS)[u]}`)
      .replace(/\bJr\./g, "Junior")
      .replace(/\bSt\.? (?=[A-Z])/g, "Saint ")
      .replace(/\s+/g, " ")
      .trim()
  );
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
  /\b([A-Z][a-z]+) (VIII|VII|VI|IV|III|II\b|(?:I|V)(?=,\s+(?:an?\s+|the\s+)?(?:who|king|son|grandson|daughter)\b|\s+(?:of|ruled)\b|\)))/g;
const NUMBERED_BOOK =
  /\b([123]) (Samuel|Kings|Chronicles|Corinthians|Thessalonians|Timothy|Peter|John|Maccabees|Esdras)\b/g;
const UNITS = { km: "kilometres", mi: "miles", m: "metres", ft: "feet" };
const UNIT_ONE = { km: "kilometre", mi: "mile", m: "metre", ft: "foot" };
// the whole quantity, so 1 km is one kilometre and 21 km is not
const UNIT = /(?<![\d.,])(\d[\d,]*(?:\.\d+)?) (km|mi|m|ft)\b(?!')/g;
// 5:24, 5:24-27, or across chapters 7:53-8:11
const BARE_REF = /(Psalms? )?\b(\d+):(\d+)(?:[-–](?:(\d+):)?(\d+))?\b/g;

/**
 * What the voice may still say wrong once `spoken` has done its part, as
 * `narrate.mjs lines` lists it: an abbreviation it doesn't expand.
 */
export function misread(text) {
  return [...text.matchAll(/\b(?:Sr|Mt|Dr|etc|vs|ca|e\.g|i\.e)\./g)].map(
    (m) => m[0],
  );
}
