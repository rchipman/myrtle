// What the narrator is sent for a line of page text (narrate.mjs): the
// page keeps its own form, the voice gets words it can't misread.

import { readFileSync } from "node:fs";

// one way to say each name (narration-names-consistent): content/speech/
// pronounce.json
const SAY = JSON.parse(readFileSync("content/pronounce.json", "utf8")).say;
// an initialism (YHWH, BSB: go-further-initialisms-said) is keyed in capitals
// and matched only so, never the word it spells ("net", "Net")
const isCaps = (k) => /^[A-Z]+$/.test(k);
const NAME_SAY = new RegExp(
  `\\b(${Object.keys(SAY)
    .filter((k) => !isCaps(k))
    .join("|")})(?=\\b|['’]s\\b)`,
  "gi",
);
const SAY_CAPS = Object.keys(SAY).filter(isCaps);
const CAPS_SAY = SAY_CAPS.length
  ? new RegExp(`\\b(${SAY_CAPS.join("|")})\\b`, "g")
  : /(?!)/g;

/**
 * The names the narrator says two ways, swapped for the respelling that
 * holds (Shinar → SHY-nar): one token, so the clip keeps its word count and
 * the aligner and the word light read it as the one word the page shows.
 * Run on what `spoken` returns.
 */
export const pronounced = (text) =>
  text
    .replace(NAME_SAY, (m) => SAY[m.toLowerCase()].say)
    .replace(CAPS_SAY, (m) => SAY[m].say);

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
      // a papyrus is numbered, not a king (Anastasi V: dive-narration)
      .replace(PAPYRUS, (_, name, n) => `${name} ${CARDINAL[n]}`)
      .replace(REGNAL, (_, name, n) => `${name} the ${ORDINAL[n]}`)
      // a book written short before its chapter and verse is said in full
      // (Dan 3:23 is Daniel, not the name Dan: go-further-narrated-review)
      .replace(BOOK_SHORT, (_, b) => BOOK_FULL[b.replace(".", "")])
      // a pair of numbered books ("1 and 2 Corinthians") says both numbers
      // in words, never "1 and Second" (rollout-further-reflect review)
      .replace(
        NUMBERED_PAIR,
        (_, a, b, book) => `${NTH[a - 1]} and ${NTH[b - 1]} ${book}`,
      )
      .replace(
        NUMBERED_BOOK,
        (_, n, book) => `${["First", "Second", "Third"][n - 1]} ${book}`,
      )
      // the Mishnah counts chapters and mishnayot, not verses (Pirkei Avot
      // 1:1: dive-narration)
      .replace(
        MISHNAH_REF,
        (_, book, c, m) => `${book}, chapter ${c}, mishnah ${m}`,
      )
      // Josephus is cited by book and section, never a decimal (Against
      // Apion 1.8: questions-read-aloud-rollout)
      .replace(JOSEPHUS_REF, (_, w, b, s) => `${w}, book ${b}, section ${s}`)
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
      // a line break in quoted verse, set as a slash, is a pause (Owen's
      // parable on the Abraham dive)
      .replace(/,?\s+\/\s+(?=\w)/g, ", ")
      // capitals that only stress a word on the page (does NOT) could be
      // spelled out (questions-read-aloud-rollout); a sign's capitals stay
      .replace(/(?<![A-Z] )\bNOT\b(?! [A-Z]{2})/g, "not")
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
  XVI: "Sixteenth",
};
const CARDINAL = {
  I: "One",
  II: "Two",
  III: "Three",
  IV: "Four",
  V: "Five",
  VI: "Six",
  VII: "Seven",
  VIII: "Eight",
};
const PAPYRUS =
  /\b(Anastasi|Harris|Westcar|Chester Beatty) (VIII|VII|VI|IV|V|III|II|I)\b/g;
// II and up are never words; I and V only where no word could be (Then I
// went, but Xerxes I, who)
// a ruler's I or V anywhere: these names never stand before the pronoun
// (Artaxerxes I, Shalmaneser V: go-further-narrated), and a pope's XVI
const REGNAL =
  /\b([A-Z][a-z]+) (XVI\b|VIII|VII|VI|IV|III|II\b|(?<=\b(?:Artaxerxes|Shalmaneser|Xerxes|Darius|Cyrus|Sargon|Ptolemy|Antiochus|Seleucus|Ramesses|Thutmose|Nebuchadnezzar) )(?:I|V)\b|(?:I|V)(?=,\s+(?:an?\s+|the\s+)?(?:who|king|son|grandson|daughter)\b|\s+(?:of|ruled)\b|\)))/g;
const NUMBERED_BOOKS =
  "Samuel|Kings|Chronicles|Corinthians|Thessalonians|Timothy|Peter|John|Maccabees|Esdras";
const NUMBERED_BOOK = new RegExp(`\\b([123]) (${NUMBERED_BOOKS})\\b`, "g");
const NUMBERED_PAIR = new RegExp(
  `\\b([123]) and ([123]) (${NUMBERED_BOOKS})\\b`,
  "g",
);
const NTH = ["First", "Second", "Third"];
const BOOK_FULL = {
  Gen: "Genesis",
  Ex: "Exodus",
  Exod: "Exodus",
  Lev: "Leviticus",
  Num: "Numbers",
  Deut: "Deuteronomy",
  Josh: "Joshua",
  Judg: "Judges",
  Sam: "Samuel",
  Kgs: "Kings",
  Chr: "Chronicles",
  Neh: "Nehemiah",
  Esth: "Esther",
  Ps: "Psalm",
  Prov: "Proverbs",
  Eccl: "Ecclesiastes",
  Isa: "Isaiah",
  Jer: "Jeremiah",
  Lam: "Lamentations",
  Ezek: "Ezekiel",
  Dan: "Daniel",
  Hos: "Hosea",
  Obad: "Obadiah",
  Mic: "Micah",
  Nah: "Nahum",
  Hab: "Habakkuk",
  Zeph: "Zephaniah",
  Hag: "Haggai",
  Zech: "Zechariah",
  Mal: "Malachi",
  Matt: "Matthew",
  Mk: "Mark",
  Lk: "Luke",
  Jn: "John",
  Rom: "Romans",
  Cor: "Corinthians",
  Gal: "Galatians",
  Eph: "Ephesians",
  Phil: "Philippians",
  Col: "Colossians",
  Thess: "Thessalonians",
  Tim: "Timothy",
  Heb: "Hebrews",
  Jas: "James",
  Pet: "Peter",
  Rev: "Revelation",
};
// only before a chapter and verse, so the tribe of Dan stays Dan
const BOOK_SHORT = new RegExp(
  `\\b(${Object.keys(BOOK_FULL).join("|")})\\.?(?= \\d+:\\d+)`,
  "g",
);
const UNITS = { km: "kilometres", mi: "miles", m: "metres", ft: "feet" };
const UNIT_ONE = { km: "kilometre", mi: "mile", m: "metre", ft: "foot" };
// the whole quantity, so 1 km is one kilometre and 21 km is not
const UNIT = /(?<![\d.,])(\d[\d,]*(?:\.\d+)?) (km|mi|m|ft)\b(?!')/g;
const MISHNAH_REF = /\b((?:Pirkei )?Avot) (\d+):(\d+)\b/g;
const JOSEPHUS_REF = /\b(Against Apion) (\d+)\.(\d+)\b/g;
// 5:24, 5:24-27, or across chapters 7:53-8:11
const BARE_REF = /(Psalms? )?\b(\d+):(\d+)(?:[-–](?:(\d+):)?(\d+))?\b/g;

/**
 * What the voice may still say wrong once `spoken` has done its part, as
 * `narrate.mjs lines` lists it before any Batch is sent (narration-pipeline-
 * checks): an abbreviation it doesn't expand, a king's numeral `spoken`
 * left (Xerxes I. or Louis XIV), a word in capitals that isn't a word
 * (YZBL), a symbol.
 */
export function misread(text) {
  return [
    ...text.matchAll(/\b(?:Sr|Mt|Dr|etc|vs|ca|e\.g|i\.e)\./g),
    ...text.matchAll(ROMAN_LEFT),
    ...[...text.matchAll(CAPS)].filter(
      // (a numeral is ROMAN_LEFT's to name)
      (m) =>
        !CAPS_OK.has(m[0]) &&
        !/^[IVXLC]+$/.test(m[0]) &&
        !inCapsRun(text, m) &&
        // an initialism pronounce.json respells is said its way
        !(isCaps(m[0]) && SAY[m[0]]),
    ),
    ...text.matchAll(/[&%§°+=#@~<>×/\\|]/g),
  ]
    .sort((a, b) => a.index - b.index)
    .map((m) => m[0]);
}

// a numeral of two letters or more after a name (II to VIII are made words
// by `spoken`), or I or V closing a clause, where the pronoun never stands
// (Xerxes I. but not Here I am)
const ROMAN_LEFT =
  /\b(?!(?:Then|Now|Here|There|So|And|But|For|If|When|Unless|Am|Did|Do|Have|Was|What|Where|Why|How|Yet|Lord|Until|Because)\b)[A-Z][a-z]+ (?:(?=[IVXLC]{2,}\b)(?:X{0,3})(?:IX|IV|V?I{0,3})|[IV](?=[.,;:)]))\b/g;
const CAPS = /\b[A-Z]{2,}\b/g;
// said as they are written: the divine name in small capitals, the eras,
// I AM
const CAPS_OK = new Set(["LORD", "GOD", "BC", "AD", "BCE", "CE", "AM"]);
// a phrase set in capitals (the sign on the cross) is read as words
const inCapsRun = (text, m) =>
  /\b[A-Z]{2,}\s*$/.test(text.slice(Math.max(0, m.index - 20), m.index)) ||
  /^\s*[A-Z]{2,}\b/.test(text.slice(m.index + m[0].length));
