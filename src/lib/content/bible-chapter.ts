/**
 * A chapter of the Bible as the reader shows it: section headings, verses,
 * and in each verse the people and places it names, marked with the card
 * each opens. Names come from the index (data/names/); where we have written
 * our own entry for someone, its card is ours (portrait, glossary, deep dive).
 */
import "server-only";
import type { MentionView } from "@/components/myrtle/mention-chip";
import { getChapter } from "@/lib/bible/text";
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
import { featuredIn, nameWhere } from "./name-reach";

export type ChapterVerse = {
  v: number;
  pieces: NamePiece[];
  /** Words of Jesus, as [start, end) offsets into the verse's text. */
  wj?: Array<[number, number]>;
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
  };
}

/** Our visible people and places, keyed by the index id they link to. */
function ownViews(): Map<string, MentionView> {
  const links = nameLinks();
  const out = new Map<string, MentionView>();
  for (const e of getContent().entities) {
    if (!isVisible(e) || (e.kind !== "person" && e.kind !== "place")) continue;
    const to = links[e.id];
    if (to) out.set(to, { ...toEntityView(e), key: `${e.kind}-${e.id}` });
  }
  return out;
}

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
  const ours = ownViews();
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
      const base = viewFor(e, ours);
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
              map: { href: atlasBookHref(slug, chapter, e.id), focus: e.id },
            }
          : view,
      );
    }
    if (!current) {
      current = [];
      blocks.push({ type: "verses", verses: current });
    }
    current.push({ v: verse.v, pieces, ...(verse.wj && { wj: verse.wj }) });
  }
  return { blocks, views };
}
