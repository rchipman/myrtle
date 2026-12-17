/**
 * A book's people, places and voices by the numbers (Rob, 2026-12-12: "top
 * speakers by word, top places by mentions, that type of thing"): counted
 * from the tagged speech in content/speech and the name index's verse lists
 * in data/names, when the page is built. Counts only, no reading.
 */
import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  chapterNames,
  nameEntry,
  nameForms,
  nameLinks,
} from "@/lib/bible/names";
import { getPortrait, namePortrait, speakerPortrait } from "@/lib/art";
import { getChapter } from "@/lib/bible/text";
import { namesPlace, spokenOf } from "@/lib/bible/names-core";
import { staysAt } from "@/lib/content/trail-core";
import { GOD_LABEL } from "@/lib/speech-tags";
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import {
  addListeners,
  emptyListeners,
  type ListenerChapter,
  type ListenerLookups,
  type Listeners,
  type Quote,
} from "@/lib/bible/listener-core";
import { isVisible } from "@/lib/content/load";
import { getContent } from "@/lib/content/site-content";
import { atlasSketches, land } from "@/lib/atlas";
import { sceneKind } from "@/lib/scene-kind";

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
  /** Who God speaks to, read from the narration (listener-core). */
  listeners: Heard;
  /** The other books its cross-references point to most. */
  echoes: Echoes;
  /** The place each run of chapters names most, in order. */
  trail: Array<{
    from: number;
    to: number;
    key: string;
    name: string;
    portrait?: string;
    /** Where it is, for the trail's map. */
    at?: { lat: number; lon: number };
    /** One plain line on what happens there (content/trails), where written. */
    note?: string;
    /** Why the story moves there from the stop before, where written. */
    why?: string;
  }>;
};

export type Heard = {
  to: Tally[];
  named: number;
  prophetic: number;
  unnamed: number;
  total: number;
};

export type Echoes = {
  books: Array<{ osis: string; count: number }>;
  /** Links into each Testament (other books only). */
  ot: number;
  nt: number;
  total: number;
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

type SpeechFile = { quotes: Quote[] };

const isGodQuote = (q: Quote) =>
  q.who === "lord" || (!q.who && !!q.label && GOD_LABEL.test(q.label));

const lookups: ListenerLookups = {
  isGod: isGodQuote,
  isPerson: (id) => nameEntry(id)?.kind === "person",
  forms: (id) => nameForms(id),
};

/** Cross-references from OpenBible.info, already trimmed to the voted ones. */
function echoCounts(osis: string): Map<string, number> {
  const m = new Map<string, number>();
  const f = join(process.cwd(), "data/xrefs", `${osis}.json`);
  if (!existsSync(f)) return m;
  const x = JSON.parse(readFileSync(f, "utf8")) as Record<
    string,
    Array<[string, number]>
  >;
  for (const refs of Object.values(x))
    for (const [ref] of refs) {
      const to = ref.split(".")[0];
      if (to !== osis) m.set(to, (m.get(to) ?? 0) + 1);
    }
  return m;
}

function echoes(m: Map<string, number>, n: number): Echoes {
  let ot = 0;
  let nt = 0;
  for (const [o, c] of m)
    if (BOOK_BY_OSIS.get(o)?.testament === "OT") ot += c;
    else nt += c;
  return {
    books: [...m]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, n)
      .map(([osis, count]) => ({ osis, count })),
    ot,
    nt,
    total: ot + nt,
  };
}

function heard(l: Listeners, n: number): Heard {
  const named = [...l.to.values()].reduce((a, b) => a + b, 0);
  return {
    to: top(l.to, n, "", true),
    named,
    prophetic: l.prophetic,
    unnamed: l.unnamed,
    total: l.total,
  };
}

/**
 * The most-named mapped place of each chapter, runs joined: "Jerusalem, 1–5", under
 * the name the chapter uses (Acts 27's "Crete", not the index's "Caphtor").
 */
/** The trail's lines, for a book that has them (content/trails/{book}.json). */
export function trailNotes(bookId: string):
  | {
      stops: Record<string, string>;
      moves?: Record<string, string>;
      /** Stops (by first chapter) that only mention a place, with why. */
      skip?: Record<string, string>;
      /** Why this book has no trail: its places are figures, not a road. */
      hide?: string;
      /** Verses that must name a place in a chapter for it to be a stop (2 unless a short book needs 1). */
      min?: number;
    }
  | undefined {
  const file = join(process.cwd(), "content", "trails", `${bookId}.json`);
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, "utf8"));
}

function withNotes(trail: BookTally["trail"], bookId: string) {
  const notes = trailNotes(bookId);
  if (notes?.hide) return [];
  if (notes?.skip) {
    // A skipped stop's chapters fold into the run before it, and two runs
    // of one place then joined by the skip become one.
    const kept: BookTally["trail"] = [];
    for (const t of trail) {
      const last = kept.at(-1);
      if (String(t.from) in notes.skip!) {
        if (last) last.to = t.to;
      } else if (last && last.key === t.key) last.to = t.to;
      else kept.push({ ...t });
    }
    // one stop left is a place, not a road
    trail = kept.length > 1 ? kept : [];
  }
  return notes
    ? trail.map((t) => ({
        ...t,
        note: notes.stops[String(t.from)],
        why: notes.moves?.[String(t.from)],
      }))
    : trail;
}

const locate = (id: string) => nameEntry(id)?.location;

function trailOf(
  perChapter: Array<Map<string, number>>,
  told: Array<Set<string>>,
  osis: string,
  min = 2,
) {
  const out: BookTally["trail"] = [];
  // Whether chapters with no stop of their own still stand at the last one.
  let carrying = false;
  perChapter.forEach((m, i) => {
    // On the map, and named in two verses or more: a passing "out of Egypt"
    // or the tabernacle's Holy Place is not where the story stands.
    const best = [...m]
      .filter(([id, c]) => c >= min && nameEntry(id)?.location)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    const last = out.at(-1);
    if (!best) {
      if (!last || !carrying) return;
      const here = new Set(m.keys());
      carrying = staysAt(last.key, here, told[i], locate);
      if (carrying) last.to = i + 1;
      return;
    }
    // Each psalm is its own poem: one set in Jerusalem says nothing of the next.
    // Revelation's visions, after the letters to the churches, are not set in
    // the last town the letters name.
    carrying = osis !== "Ps" && !(osis === "Rev" && i + 1 >= 3);
    if (last && last.key === best[0]) last.to = i + 1;
    else {
      const text = getChapter("BSB", osis, i + 1)
        .verses.map((v) => v.text)
        .join(" ");
      const own = nameEntry(best[0])?.name;
      const forms = own
        ? [own, ...nameForms(best[0]).filter((f) => f !== own)]
        : nameForms(best[0]);
      const said = forms.find((f) =>
        new RegExp(`\\b${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(
          text,
        ),
      );
      out.push({
        from: i + 1,
        to: i + 1,
        key: best[0],
        portrait: placeFace(best[0]),
        at: nameEntry(best[0])?.location && {
          lat: nameEntry(best[0])!.location!.lat,
          lon: nameEntry(best[0])!.location!.lon,
        },
        name: said ?? nameEntry(best[0])?.name ?? best[0],
      });
    }
  });
  return out;
}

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

/** Name-index id → our own place entity, where we wrote one. */
let ourPlaces: Map<string, { id: string; portrait?: string }> | undefined;

/** A place's medallion, as the reader and the Atlas show it (Rob,
 * 2026-12-13: "use the place medallions"): our painted portrait, else the
 * index's, else the sketch for its kind of place. */
function placeFace(indexId: string): string | undefined {
  if (!ourPlaces) {
    const links = nameLinks();
    ourPlaces = new Map();
    for (const e of getContent().entities)
      if (isVisible(e) && e.kind === "place" && links[e.id])
        ourPlaces.set(links[e.id], e);
  }
  const own = ourPlaces.get(indexId);
  if (own?.portrait && getPortrait(own.portrait)) return own.portrait;
  const e = nameEntry(indexId);
  const named = e && namePortrait(e);
  if (named) return named;
  return atlasSketches()[sceneKind(land(own?.id ?? indexId), undefined)];
}

const withPlaceFaces = (t: Tally[]): Tally[] =>
  t.map((p) => ({ ...p, portrait: placeFace(p.key) }));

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

/** The raw counts for one book, before they are ranked. */
function counted(bookId: string, osis: string, chapters: number) {
  const speakers = new Map<string, number>();
  const perChapter = new Map<string, number[]>();
  let spokenWords = 0;
  const listeners = emptyListeners();
  const dir = join(process.cwd(), "content/speech", bookId);
  if (existsSync(dir))
    for (const f of readdirSync(dir)) {
      if (!f.endsWith(".json")) continue;
      const file = JSON.parse(readFileSync(join(dir, f), "utf8")) as SpeechFile;
      const ch = Number.parseInt(f, 10);
      if (ch >= 1 && ch <= chapters && file.quotes.some(isGodQuote)) {
        const lc: ListenerChapter = {
          verses: new Map(
            getChapter("BSB", osis, ch).verses.map((v) => [v.v, v.text]),
          ),
          names: chapterNames(osis, ch),
          quotes: file.quotes,
        };
        addListeners(listeners, [lc], lookups);
      }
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
  const placeChapters: Array<Map<string, number>> = [];
  // the places each chapter names outside speech
  const placeTold: Array<Set<string>> = [];
  const isPlace = (id: string) => nameEntry(id)?.kind === "place";
  for (let c = 1; c <= chapters; c++) {
    const here = new Map<string, number>();
    const told = new Set<string>();
    placeChapters.push(here);
    placeTold.push(told);
    const verses = getChapter("BSB", osis, c).verses;
    const named = chapterNames(osis, c);
    const spoken = spokenOf(verses, named, nameForms, isPlace);
    for (const [v, ids] of Object.entries(named))
      for (const id of new Set(ids)) {
        const e = nameEntry(id);
        if (e?.kind === "person") add(people, id, 1);
        else if (
          e?.kind === "place" &&
          namesPlace(verses[Number(v) - 1]?.text ?? "", id, nameForms(id))
        ) {
          add(places, id, 1);
          add(here, id, 1);
          if (!spoken.get(id)?.has(Number(v))) told.add(id);
        }
      }
  }

  const said = new Map<string, number>();
  const known = concepts();
  for (let c = 1; c <= chapters; c++)
    for (const v of getChapter("BSB", osis, c).verses) {
      const text = v.text.toLowerCase();
      for (const k of known) if (k.re.test(text)) add(said, k.id, 1);
    }
  return {
    speakers,
    perChapter,
    spokenWords,
    people,
    places,
    said,
    listeners,
    placeChapters,
    placeTold,
  };
}

function rankConcepts(said: Map<string, number>, n: number): Tally[] {
  const known = concepts();
  return [...said]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([key, count]) => ({
      key,
      name: known.find((k) => k.id === key)?.name ?? key,
      count,
    }));
}

export function bookTally(
  bookId: string,
  osis: string,
  chapters: number,
  n = 8,
): BookTally {
  const {
    speakers,
    perChapter,
    spokenWords,
    people,
    places,
    said,
    listeners,
    placeChapters,
    placeTold,
  } = counted(bookId, osis, chapters);
  const conceptsUsed = rankConcepts(said, n);
  const speaking = top(speakers, n, osis, true);
  return {
    speakers: speaking,
    voices: speaking.slice(0, 5).map((t) => ({
      ...t,
      chapters: perChapter.get(t.key) ?? [],
    })),
    spokenWords,
    people: top(people, n, osis, true),
    places: withPlaceFaces(top(places, n, osis, false)),
    concepts: conceptsUsed,
    listeners: heard(listeners, n),
    echoes: echoes(echoCounts(osis), n),
    trail: withNotes(
      trailOf(placeChapters, placeTold, osis, trailNotes(bookId)?.min),
      bookId,
    ),
  };
}

/** A book's trail before its notes and skips, for checking trail files. */
export function rawTrail(bookId: string, osis: string, chapters: number) {
  const { placeChapters, placeTold } = counted(bookId, osis, chapters);
  return trailOf(placeChapters, placeTold, osis, trailNotes(bookId)?.min);
}

export type BibleTally = Omit<BookTally, "voices" | "echoes" | "trail"> & {
  /** The Old Testament books the New points back to most, and the reverse. */
  echoes: {
    otDrawnOn: Array<{ osis: string; count: number }>;
    ntLeaning: Array<{ osis: string; count: number }>;
    /** New Testament links into the Old, and Old into the New. */
    ntToOt: number;
    otToNt: number;
    total: number;
  };

  /** The top voices' words book by book, in Bible order. */
  voices: Array<Tally & { books: number[] }>;
  /** The books in the order of each voice's strip. */
  books: Array<{ id: string; osis: string; name: string }>;
};

/**
 * The whole Bible's voices, people, places and ideas: every book's counts
 * added. Unnamed speakers ("the woman") are left out here, since one label
 * across 66 books is many people; the labels that are God count as God.
 */
export function bibleTally(
  books: Array<{ id: string; osis: string; name: string; chapters: number }>,
  n = 8,
): BibleTally {
  const speakers = new Map<string, number>();
  const perBook = new Map<string, number[]>();
  const people = new Map<string, number>();
  const places = new Map<string, number>();
  const said = new Map<string, number>();
  const listeners = emptyListeners();
  const drawn = new Map<string, number>();
  const leaning = new Map<string, number>();
  let ntToOt = 0;
  let otToNt = 0;
  let links = 0;
  let spokenWords = 0;
  books.forEach((b, i) => {
    const c = counted(b.id, b.osis, b.chapters);
    for (const [k, v] of c.listeners.to) add(listeners.to, k, v);
    listeners.prophetic += c.listeners.prophetic;
    listeners.unnamed += c.listeners.unnamed;
    listeners.total += c.listeners.total;
    const nt = BOOK_BY_OSIS.get(b.osis)?.testament === "NT";
    for (const [to, n] of echoCounts(b.osis)) {
      links += n;
      const toOt = BOOK_BY_OSIS.get(to)?.testament === "OT";
      if (nt && toOt) {
        ntToOt += n;
        add(drawn, to, n);
        add(leaning, b.osis, n);
      } else if (!nt && !toOt) otToNt += n;
    }

    spokenWords += c.spokenWords;
    for (const [k, w] of c.speakers) {
      const key = k.startsWith("label:")
        ? GOD_LABEL.test(k.slice(6))
          ? "lord"
          : undefined
        : k;
      if (!key) continue;
      add(speakers, key, w);
      const row = perBook.get(key) ?? Array<number>(books.length).fill(0);
      row[i] += w;
      perBook.set(key, row);
    }
    for (const [k, v] of c.people) add(people, k, v);
    for (const [k, v] of c.places) add(places, k, v);
    for (const [k, v] of c.said) add(said, k, v);
  });
  const speaking = top(speakers, n, "", true);
  return {
    speakers: speaking,
    voices: speaking.slice(0, 6).map((t) => ({
      ...t,
      books: perBook.get(t.key) ?? [],
    })),
    books: books.map(({ id, osis, name }) => ({ id, osis, name })),
    spokenWords,
    people: top(people, n, "", true),
    places: withPlaceFaces(top(places, n, "", false)),
    concepts: rankConcepts(said, n),
    listeners: heard(listeners, n),
    echoes: {
      otDrawnOn: echoes(drawn, n).books,
      ntLeaning: echoes(leaning, n).books,
      ntToOt,
      otToNt,
      total: links,
    },
  };
}
