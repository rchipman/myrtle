/**
 * A chapter of the Bible as the reader shows it: section headings, verses,
 * and in each verse the people and places it names, marked with the card
 * each opens. Names come from the index (data/names/); where we have written
 * our own entry for someone, its card is ours (portrait, glossary, deep dive).
 */
import { markOfName } from "@/lib/marks";
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { MentionView } from "@/components/myrtle/mention-chip";
import { getChapter } from "@/lib/bible/text";
import { textNoteAt } from "@/lib/bible/text-notes";
import {
  chapterNames,
  markNames,
  nameEntry,
  nameForms,
  nameLinks,
  type NameEntry,
  type NamePiece,
} from "@/lib/bible/names";
import type { Translation } from "./schema";
import { isVisible } from "./load";
import { BOOK_BY_OSIS, bookSlug } from "@/lib/bible/books";
import { atlasBookHref } from "@/lib/atlas-href";
import { getContent, toEntityView } from "./site-content";
import {
  nameStandInKind,
  speakerStandInKind,
  stagePortrait,
  standIn,
} from "@/lib/art";
import { chapterEra, featuredIn, nameWhere } from "./name-reach";
import type { EraId } from "@/lib/story";
import {
  speechByVerse,
  type SpeechFile,
  type SpokenRange,
  type VerseSpeech,
} from "@/lib/speech-tags";
import type { CarriedFile } from "@/lib/speech-kjv";

export type ChapterVerse = {
  v: number;
  pieces: NamePiece[];
  /** What is said in it, as [start, end) offsets into the verse's text:
   * tagged dialogue (content/speech/) and the BSB's words of Jesus. */
  speech?: VerseSpeech[];
  /** A "Did you know?" note on a debated passage (src/lib/bible/text-notes.ts). */
  note?: string;
};
export type ChapterBlock =
  | { type: "heading"; text: string }
  | { type: "verses"; verses: ChapterVerse[] };

const LABEL: Partial<Record<NameEntry["kind"], string>> = {
  group: "People",
  being: "Spirit or god",
  other: "Word or name",
};

/** The card for an index entry: ours where we wrote one, else the index's. */
function viewFor(e: NameEntry, ours: Map<string, MentionView>): MentionView {
  const own = ours.get(e.id);
  if (own) return own;
  return {
    id: e.id,
    key: `name-${e.id}`,
    kind: e.kind === "place" ? "place" : "person",
    label: LABEL[e.kind],
    name: e.name,
    summary: e.brief ?? e.about ?? "",
    glossary: false,
    mark: markOfName(e),
    // no art of its own: the stand-in for its kind and time, never a letter
    portrait: standIn(nameStandInKind(e), e.id),
  };
}

/** One of ours at a verse wears its life-stage portrait there, if it has one. */
function staged(
  view: MentionView,
  book: string,
  chapter: number,
  verse: number,
): MentionView {
  if (view.key.startsWith("name-")) return view;
  const stage = stagePortrait(`${view.kind}:${view.id}`, book, chapter, verse);
  return stage ? { ...view, portrait: stage } : view;
}

/** Our visible people and places, keyed by the index id they link to. */
function ownViews(era?: EraId): Map<string, MentionView> {
  const links = nameLinks();
  const out = new Map<string, MentionView>();
  for (const e of getContent().entities) {
    if (!isVisible(e) || (e.kind !== "person" && e.kind !== "place")) continue;
    const to = links[e.id];
    if (to) out.set(to, { ...toEntityView(e, era), key: `${e.kind}-${e.id}` });
  }
  return out;
}

/** The tagged dialogue of a chapter, where its book has been read through. */
export function tagged(book: string, chapter: number): SpeechFile | undefined {
  const id = getContent().books.find((b) => b.osis === book)?.id;
  if (!id) return undefined;
  const file = join(process.cwd(), "content/speech", id, `${chapter}.json`);
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, "utf8")) as SpeechFile;
}

/** The BSB's tagged dialogue carried onto the KJV wording
 * (scripts/speech/carry-to-kjv.ts), where its book has been read through. */
function carried(book: string, chapter: number): CarriedFile | undefined {
  const id = getContent().books.find((b) => b.osis === book)?.id;
  if (!id) return undefined;
  const file = join(process.cwd(), "content/speech-kjv", id, `${chapter}.json`);
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, "utf8")) as CarriedFile;
}

/** The chapter's spoken ranges in a translation: the BSB's tags where their
 * quotation marks still sit where they were tagged, the KJV's as carried. */
function spokenRanges(
  translation: Translation,
  book: string,
  chapter: number,
  text: Map<number, string>,
): SpokenRange[] | undefined {
  if (translation === "KJV") return carried(book, chapter)?.quotes;
  const file = tagged(book, chapter);
  // a quote whose marks have moved (the text was re-imported) is left out
  return file?.quotes.filter(
    (q) =>
      /[“‘]/.test(text.get(q.from[0])?.[q.from[1]] ?? "") &&
      (q.open || /[”’]/.test(text.get(q.to[0])?.[q.to[1] - 1] ?? "")),
  );
}

/** Each verse's speech: the BSB's own words of Jesus first, then the tags. */
function chapterSpeech(
  translation: Translation,
  book: string,
  chapter: number,
  verses: { v: number; text?: string; wj?: Array<[number, number]> }[],
): Map<number, VerseSpeech[]> {
  const out = new Map<number, VerseSpeech[]>();
  for (const v of verses)
    if (v.wj?.length)
      out.set(
        v.v,
        v.wj.map(([start, end]) => ({
          start,
          end,
          speaker: "Jesus",
          who: "jesus",
          divine: "jesus" as const,
        })),
      );
  const text = new Map(verses.map((v) => [v.v, v.text ?? ""]));
  const quotes = spokenRanges(translation, book, chapter, text);
  if (!quotes) return out;
  const lengths = new Map([...text].map(([v, t]) => [v, t.length]));
  for (const [v, said] of speechByVerse(quotes, lengths, (id) =>
    id === "lord" ? "God" : nameEntry(id)?.name,
  )) {
    // the BSB's words of Jesus (above) claim everything inside his speech,
    // quotes he quotes too; the KJV has no such markup, so his tagged
    // speech goes first to the same effect
    const list =
      translation === "KJV"
        ? [
            ...said.filter((s) => s.divine === "jesus"),
            ...said.filter((s) => s.divine !== "jesus"),
          ]
        : said;
    out.set(v, [
      ...(out.get(v) ?? []),
      ...list.map((s) => {
        // a speaker named only by a label gets the sketch for their kind
        const p =
          !s.who && s.speaker
            ? standIn(speakerStandInKind(s.speaker, book))
            : undefined;
        return p ? { ...s, portrait: p } : s;
      }),
    ]);
  }
  return out;
}

/** How many words the chapter has (BSB), for how long reading it takes. */
export const chapterWords = (book: string, chapter: number) =>
  getChapter("BSB", book, chapter).verses.reduce(
    (n, v) => n + v.text.split(/\s+/).filter(Boolean).length,
    0,
  );

/**
 * Blocks for one translation of a chapter, and the cards its names open. A
 * name is marked the first time it appears in each section, so a chapter
 * about Abraham isn't a page of underlines.
 */
export function chapterView(
  translation: Translation,
  book: string,
  chapter: number,
): { blocks: ChapterBlock[]; views: Map<string, MentionView> } {
  const data = getChapter(translation, book, chapter);
  const slug = bookSlug(BOOK_BY_OSIS.get(book)!);
  const names = chapterNames(book, chapter);
  // the powers a place's little map shows (src/components/myrtle/place-map.tsx)
  // and the "Then" line its card shows
  const era = chapterEra(book, chapter);
  const ours = ownViews(era);
  const speech = chapterSpeech(translation, book, chapter, data.verses);
  const views = new Map<string, MentionView>();
  const blocks: ChapterBlock[] = [];
  let current: ChapterVerse[] | null = null;
  let seen = new Set<string>();
  for (const verse of data.verses) {
    const heading = data.headings?.find((h) => h.before === verse.v);
    if (heading) {
      blocks.push({ type: "heading", text: heading.text });
      current = null;
      seen = new Set();
    }
    if (verse.omitted || !verse.text) continue;
    const pieces = markNames(
      verse.text,
      names[String(verse.v)] ?? [],
      nameForms,
      seen,
    );
    for (const p of pieces) {
      if (typeof p === "string" || views.has(p.id)) continue;
      const e = nameEntry(p.id);
      if (!e) continue;
      const own = ours.has(e.id);
      const base = staged(viewFor(e, ours), book, chapter, verse.v);
      const featured = own ? featuredIn(base.kind, base.id) : [];
      const where = nameWhere(e.id, book, chapter);
      const view: MentionView = {
        ...base,
        ...(where && { where }),
        ...(featured.length > 0 && { featured }),
      };
      // a place we can pin opens the chapter's map (src/lib/atlas-book.ts)
      views.set(
        p.id,
        e.kind === "place" && e.location && e.location.confidence !== "unknown"
          ? {
              ...view,
              map: {
                href: atlasBookHref(slug, chapter, e.id),
                focus: e.id,
                spot: {
                  lat: e.location.lat,
                  lon: e.location.lon,
                  confidence: e.location.confidence,
                  ...(era && { era }),
                },
              },
            }
          : view,
      );
    }
    if (!current) {
      current = [];
      blocks.push({ type: "verses", verses: current });
    }
    const said = speech.get(verse.v);
    const note = textNoteAt(translation, { book, chapter, verse: verse.v });
    current.push({
      v: verse.v,
      pieces,
      ...(said && { speech: said }),
      ...(note && { note }),
    });
  }
  return { blocks, views };
}

/** Who speaks in a chapter, as the read-along shows them: a name and medallion. */
export type Speaker = {
  name: string;
  portrait?: string;
  kind: string;
  divine?: boolean;
};

/**
 * The speakers a chapter's dialogue names, keyed by index id. God has no
 * medallion of his own (no picture of God); everyone else has theirs or the
 * stand-in for their kind, never a letter.
 */
/**
 * Who says what in a chapter, without building its view: each verse's
 * speech and the speakers it names, for the mini reader (api/voices).
 */
export function chapterVoices(
  translation: Translation,
  book: string,
  chapter: number,
): {
  speech: Record<number, VerseSpeech[]>;
  speakers: Record<string, Speaker>;
} {
  const speech = chapterSpeech(
    translation,
    book,
    chapter,
    getChapter(translation, book, chapter).verses,
  );
  // our own card only for those who speak: building every one is slow
  const links = nameLinks();
  const own = (nid: string) => {
    const e = getContent().entities.find(
      (e) =>
        links[e.id] === nid &&
        isVisible(e) &&
        (e.kind === "person" || e.kind === "place"),
    );
    return e ? { ...toEntityView(e), key: `${e.kind}-${e.id}` } : undefined;
  };
  const speakers: Record<string, Speaker> = {};
  for (const [v, list] of speech)
    for (const s of list) {
      if (!s.who || speakers[s.who]) continue;
      if (s.who === "lord") {
        speakers.lord = { name: "God", kind: "person", divine: true };
        continue;
      }
      const e = nameEntry(s.who);
      if (!e) continue;
      const mine = own(s.who);
      const view = staged(mine ?? viewFor(e, new Map()), book, chapter, v);
      speakers[s.who] = {
        name: view.name,
        kind: view.kind,
        ...(view.portrait && { portrait: view.portrait }),
        ...(s.divine && { divine: true }),
      };
    }
  return { speech: Object.fromEntries(speech), speakers };
}

export function chapterSpeakers(
  blocks: ChapterBlock[],
  book: string,
  chapter: number,
): Record<string, Speaker> {
  const ours = ownViews();
  const out: Record<string, Speaker> = {};
  for (const b of blocks)
    if (b.type === "verses")
      for (const v of b.verses)
        for (const s of v.speech ?? []) {
          if (!s.who || out[s.who]) continue;
          if (s.who === "lord") {
            out.lord = { name: "God", kind: "person", divine: true };
            continue;
          }
          const e = nameEntry(s.who);
          if (!e) continue;
          const view = staged(viewFor(e, ours), book, chapter, v.v);
          out[s.who] = {
            name: view.name,
            kind: view.kind,
            ...(view.portrait && { portrait: view.portrait }),
            ...(s.divine && { divine: true }),
          };
        }
  return out;
}
