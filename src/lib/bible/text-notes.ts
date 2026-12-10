/**
 * "Did you know?" notes on passages whose text scholars debate (Rob,
 * 2026-12-09: "it's worth adding what is debated and let the reader
 * decide"; "a footnote in the text with a superscript icon and if the quotes
 * are used in any thing directly a tooltip"). The reader marks the note's
 * first verse; a quote that takes in any verse of it carries the note.
 * Plain words, no side taken.
 */
import type { Translation } from "@/lib/content/schema";
import { expandRef, type VerseId } from "./reference";

export type TextNote = {
  /** The verses the note is about, as a reference ("John 7:53-8:11"). */
  ref: string;
  /** The translations that print these verses; both when unset. */
  in?: Translation[];
  text: string;
};

/** Verses the KJV prints that most early manuscripts lack, so the BSB leaves them out. */
const KJV_ONLY = [
  "Matt 17:21",
  "Matt 18:11",
  "Matt 23:14",
  "Mark 7:16",
  "Mark 9:44",
  "Mark 9:46",
  "Mark 11:26",
  "Mark 15:28",
  "Luke 17:36",
  "Luke 23:17",
  "John 5:4",
  "Acts 8:37",
  "Acts 15:34",
  "Acts 24:7",
  "Acts 28:29",
  "Rom 16:24",
];

export const TEXT_NOTES: TextNote[] = [
  {
    ref: "Mark 16:9-20",
    text: "The two oldest complete copies of Mark end at verse 8. Verses 9 to 20, the longer ending, are missing from them, and scholars debate whether they were added later. Most Bibles print them with a note.",
  },
  {
    ref: "John 7:53-8:11",
    text: "This story of the woman caught in adultery is missing from the oldest copies of John, and some later copies place it elsewhere. Many scholars think it was added later; others defend it. Most Bibles print it with a note.",
  },
  {
    ref: "Luke 22:43-44",
    text: "These two verses, the angel and the sweat like drops of blood, are in some of the earliest copies of Luke and missing from others. Scholars are divided on whether Luke wrote them.",
  },
  {
    ref: "1 John 5:7-8",
    in: ["KJV"],
    text: "The words about the Father, the Word and the Holy Ghost bearing record in heaven appear in only a few late Greek copies. Most modern translations, the BSB among them, leave them out.",
  },
  ...KJV_ONLY.map((ref): TextNote => ({
    ref,
    in: ["KJV"],
    text: "This verse is missing from most early copies, so most modern translations, the BSB among them, leave it out or give it in a footnote.",
  })),
];

const key = (v: VerseId) => `${v.book}.${v.chapter}.${v.verse}`;

/**
 * Each note with its verses, worked out once, and where the reader marks it:
 * its first verse in each chapter it spans (John 7:53 and John 8:1).
 */
let expanded: Array<
  TextNote & { verses: Set<string>; marks: Set<string> }
> | null = null;
function notes() {
  return (expanded ??= TEXT_NOTES.map((n) => {
    const verses = expandRef(n.ref);
    const marks = new Set<string>();
    let chapter = "";
    for (const v of verses) {
      if (`${v.book}.${v.chapter}` === chapter) continue;
      chapter = `${v.book}.${v.chapter}`;
      marks.add(key(v));
    }
    return { ...n, verses: new Set(verses.map(key)), marks };
  }));
}

const shows = (n: TextNote, t: Translation) => !n.in || n.in.includes(t);

/** The note the reader marks on this verse, if any. */
export function textNoteAt(
  translation: Translation,
  v: VerseId,
): string | undefined {
  const k = key(v);
  return notes().find((n) => n.marks.has(k) && shows(n, translation))?.text;
}

/** The note for a quote that takes in any of its verses, if any. */
export function textNoteFor(
  translation: Translation,
  ref: string,
): string | undefined {
  let verses: VerseId[];
  try {
    verses = expandRef(ref);
  } catch {
    return undefined;
  }
  const ks = verses.map(key);
  return notes().find(
    (n) => shows(n, translation) && ks.some((k) => n.verses.has(k)),
  )?.text;
}
