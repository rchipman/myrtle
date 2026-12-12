/**
 * A book's people, places and voices by the numbers (Rob, 2026-12-12: "top
 * speakers by word, top places by mentions, that type of thing"): counted
 * from the tagged speech in content/speech and the name index's verse lists
 * in data/names, when the page is built. Counts only, no reading.
 */
import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chapterNames, nameEntry, nameLinks } from "@/lib/bible/names";
import { getPortrait, namePortrait, speakerPortrait } from "@/lib/art";
import { getChapter } from "@/lib/bible/text";
import { GOD_LABEL } from "@/lib/speech-tags";
import { isVisible } from "@/lib/content/load";
import { getContent } from "@/lib/content/site-content";

export type Tally = {
  key: string;
  name: string;
  count: number;
  /** The portrait the reader sees for them elsewhere, when there is one. */
  portrait?: string;
  /** God: the hand from the clouds, never a figure. */
  god?: boolean;
};

export type BookTally = {
  /** Who speaks most, in words of the BSB text. God counted as "God". */
  speakers: Tally[];
  /** The top voices' words chapter by chapter (index 0 is chapter 1). */
  voices: Array<Tally & { chapters: number[] }>;
  /** Every word spoken aloud in the book, for its share of the whole. */
  spokenWords: number;
  /** People named in the most verses. */
  people: Tally[];
  /** Places named in the most verses. */
  places: Tally[];
  /** Glossary concepts whose words the most verses use; key is the id. */
  concepts: Tally[];
};

/**
 * How the text says each glossary concept, as the BSB words it: "Loyal love"
 * is the BSB's "loving devotion", "Messiah" is also "Christ". Lower case, whole
 * words. Concepts the text never names in a word (Providence, the Fall) have
 * none and are not counted.
 */
const CONCEPT_WORDS: Record<string, string> = {
  blessing: "bless(?:es|ed|ing|ings)?",
  covenant: "covenants?",
  creation: "creat(?:e|ed|es|ion|or)",
  discipleship: "disciples?",
  faith: "faith",
  forgiveness: "forgiv(?:e|es|en|eness|ing)|forgave",
  grace: "grace|gracious",
  hope: "hop(?:e|es|ed|ing)",
  "image-of-god": "image of god|in (?:our|his)(?: own)? image",
  "jews-and-gentiles": "gentiles?",
  "kingdom-of-god": "kingdom of (?:god|heaven)",
  law: "laws?",
  love: "lov(?:e|es|ed|ing)",
  loyalty: "loving devotion|loyal love|steadfast love",
  messiah: "messiah|christ",
  nations: "nations",
  passover: "passover",
  promise: "promis(?:e|es|ed)",
  redemption: "redeem(?:s|ed|er)?|redemption|ransom(?:ed)?",
  resurrection: "resurrection",
  righteousness: "righteous(?:ness)?",
  sin: "sin(?:s|ned|ner|ners|ful|ning)?",
};

let conceptRes: Array<{ id: string; name: string; re: RegExp }> | undefined;
function concepts() {
  conceptRes ??= getContent()
    .entities.filter(
      (e) => e.kind === "theme" && isVisible(e) && CONCEPT_WORDS[e.id],
    )
    .map((e) => ({
      id: e.id,
      name: e.name,
      re: new RegExp(
        // not "father-in-law" for Law
        `(?<![\\p{L}-])(?:${CONCEPT_WORDS[e.id]})(?![\\p{L}-])`,
        "u",
      ),
    }));
  return conceptRes;
}

type SpeechFile = {
  quotes: { text: string; who?: string; label?: string }[];
};

const wordCount = (text: string) =>
  text.match(/[\p{L}\p{N}’']+/gu)?.length ?? 0;

const add = (m: Map<string, number>, k: string, n: number) =>
  m.set(k, (m.get(k) ?? 0) + n);

/** Labels read as a name in a list: "the woman" → "The woman". */
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Name-index id → our own entity, where we wrote one. */
let ours: Map<string, { portrait?: string }> | undefined;
function ourEntity(indexId: string) {
  if (!ours) {
    const links = nameLinks();
    ours = new Map();
    for (const e of getContent().entities)
      if (isVisible(e) && e.kind === "person" && links[e.id])
        ours.set(links[e.id], e);
  }
  return ours.get(indexId);
}

/** The face they wear in the reader: our portrait, else the stand-in. */
function faceOf(indexId: string): string | undefined {
  const own = ourEntity(indexId)?.portrait;
  if (own && getPortrait(own)) return own;
  const e = nameEntry(indexId);
  return e ? namePortrait(e) : undefined;
}

/** Counted by key, so two people who share a name stay apart. */
function top(
  m: Map<string, number>,
  n: number,
  osis: string,
  faces: boolean,
): Tally[] {
  return [...m]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([key, count]) => {
      if (key === "lord") return { key, name: "God", count, god: true };
      if (key.startsWith("label:")) {
        const label = key.slice(6);
        if (GOD_LABEL.test(label))
          return { key, name: capital(label), count, god: true };
        return {
          key,
          name: capital(label),
          count,
          portrait: faces ? speakerPortrait(label, osis) : undefined,
        };
      }
      return {
        key,
        name: nameEntry(key)?.name ?? key,
        count,
        portrait: faces ? faceOf(key) : undefined,
      };
    });
}

export function bookTally(
  bookId: string,
  osis: string,
  chapters: number,
  n = 8,
): BookTally {
  const speakers = new Map<string, number>();
  const perChapter = new Map<string, number[]>();
  let spokenWords = 0;
  const dir = join(process.cwd(), "content/speech", bookId);
  if (existsSync(dir))
    for (const f of readdirSync(dir)) {
      if (!f.endsWith(".json")) continue;
      const file = JSON.parse(readFileSync(join(dir, f), "utf8")) as SpeechFile;
      const ch = Number.parseInt(f, 10);
      for (const q of file.quotes) {
        const words = wordCount(q.text);
        spokenWords += words;
        const who = q.who ?? (q.label && `label:${q.label}`);
        if (!who) continue;
        add(speakers, who, words);
        if (ch >= 1 && ch <= chapters) {
          const row = perChapter.get(who) ?? Array<number>(chapters).fill(0);
          row[ch - 1] += words;
          perChapter.set(who, row);
        }
      }
    }

  const people = new Map<string, number>();
  const places = new Map<string, number>();
  for (let c = 1; c <= chapters; c++)
    for (const ids of Object.values(chapterNames(osis, c)))
      for (const id of new Set(ids)) {
        const e = nameEntry(id);
        if (e?.kind === "person") add(people, id, 1);
        else if (e?.kind === "place") add(places, id, 1);
      }

  const said = new Map<string, number>();
  const known = concepts();
  for (let c = 1; c <= chapters; c++)
    for (const v of getChapter("BSB", osis, c).verses) {
      const text = v.text.toLowerCase();
      for (const k of known) if (k.re.test(text)) add(said, k.id, 1);
    }
  const conceptsUsed = [...said]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([key, count]) => ({
      key,
      name: known.find((k) => k.id === key)?.name ?? key,
      count,
    }));

  const speaking = top(speakers, n, osis, true);
  return {
    speakers: speaking,
    voices: speaking.slice(0, 5).map((t) => ({
      ...t,
      chapters: perChapter.get(t.key) ?? [],
    })),
    spokenWords,
    people: top(people, n, osis, true),
    places: top(places, n, osis, false),
    concepts: conceptsUsed,
  };
}
