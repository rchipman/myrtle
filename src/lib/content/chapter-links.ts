/**
 * What the rest of Myrtle has to say about one chapter of the Bible: the
 * reader's side panel. Its cast and places in order of appearance (from the
 * names index), and links out to our key ideas, Path sessions, Atlas journeys
 * and places, and deep dives that cover the chapter, so reading the Bible and
 * exploring Myrtle are one place, not two.
 */
import { ideaHref } from "@/lib/idea-href";
import "server-only";
import { cache } from "react";
import { BOOK_BY_OSIS, bookIndex, bookSlug } from "@/lib/bible/books";
import { parseRef } from "@/lib/bible/reference";
import { chapterXrefs, type CrossRef } from "@/lib/bible/xrefs";
import { getChapter } from "@/lib/bible/text";
import { findTerms, THEN_NOW_KIND_LABEL } from "@/lib/then-now";
import {
  chapterNames,
  nameEntry,
  nameForms,
  spokenOf,
  nameLinks,
  NEVER_UNDERLINED,
  type NameEntry,
} from "@/lib/bible/names";
import type { LocatorPlace } from "@/components/myrtle/chart-locator";
import { getPortrait, namePortrait, stagePortrait } from "@/lib/art";
import { allScenes } from "@/lib/scenes";
import { chapterArt } from "@/lib/chapter-art";
import { glossaryListHref } from "@/lib/glossary-letters";
import { SHOW_DRAFTS } from "@/lib/drafts";
import { tagged } from "./bible-chapter";
import { chapterCues, type ChapterThing } from "./chapter-cues";
import { cueVerses } from "@/lib/cues";
import { chapterEra } from "./name-reach";
import { placeWithin } from "./place-within";
import { isVisible } from "./load";
import { visiblePaths } from "./paths";
import type { BookArtImage, Echo, Entity } from "./schema";
import {
  frozen,
  getContent,
  once,
  sourcesById,
  visibleDives,
  visibleIdeasByBook,
} from "./site-content";

export type ChapterLink = {
  href: string;
  title: string;
  note?: string;
  /** For a key idea: the verses of this chapter it reads. */
  verses?: number[];
};

export type CastMember = {
  id: string;
  name: string;
  kind: NameEntry["kind"];
  /** One line on who or what this is. */
  about?: string;
  /** Verses of this chapter that name them. */
  verses: number[];
  /** Of those, the ones that only speak of them (names-core spokenOf). */
  spoken?: number[];
  /** A place: what it lies within, out to the power over it (place-within). */
  within?: string[];
  /** A group: what sort, a people, a tribe, a party (groupSort). */
  sort?: string;
  /** Our own entry for them, where we wrote one. */
  ours?: { kind: string; id: string; name: string };
  /** Our painted portrait, where there is one. */
  portrait?: string;
  /** Where to go next for them: deep dive, glossary, Atlas. */
  links: ChapterLink[];
};

/** An aside on where the chapter shows up in modern media, with its sources. */
export type EchoView = {
  id: string;
  work: Echo["work"];
  link: Echo["link"];
  text: string;
  sources: { title: string; url: string }[];
};

/** A Then & Now entry the chapter's text uses: a measure, coin, hour, role, custom or word. */
export type ChapterWord = {
  id: string;
  term: string;
  kind: string;
  /** One line, with its modern value where it has one. */
  summary: string;
  verses: number[];
};

/** A key event of the book told in this chapter, for "On the map". */
export type ChapterEvent = {
  id: string;
  title: string;
  text: string;
  ref: string;
  /** The verses of this chapter it tells. */
  verses: number[];
  /** Where it happened, as its pin names it. */
  place?: string;
  /** What that place lies within (place-within). */
  within?: string[];
};

/**
 * A stretch of the story the follow-along panel shows at once: authored in
 * the chapter's cue file, else one per BSB section heading.
 */
export type ChapterScene = {
  from: number;
  to: number;
  title?: string;
  /** Where it happens, when the scene says. */
  place?: { id: string; name: string; within?: string[] };
  /** Who is there though the verses don't name them (index ids). */
  cast?: string[];
  /** Anecdotes and facts, each from its verse on. */
  notes?: { from: number; text: string }[];
};

/** A picture the listening dock shows over a run of verses. */
export type ChapterPicture = { from: number; to: number; image: BookArtImage };

export type ChapterLinks = {
  /** The book's Myrtle id and the chapter, for the map ("genesis", 4). */
  bookId: string;
  chapter: number;
  /** The locator's place, as the index of names knows it. */
  mapAt?: string;
  /** The book's key events this chapter tells (content/books/<id>/map.json). */
  events: ChapterEvent[];
  people: CastMember[];
  places: CastMember[];
  /** Our key ideas whose passages fall in this chapter. */
  ideas: ChapterLink[];
  /** Path sessions that read this chapter. */
  sessions: ChapterLink[];
  /** Atlas journeys with a stop in this chapter. */
  journeys: ChapterLink[];
  /** Where it echoes in films, books, songs and shows. */
  echoes: EchoView[];
  /** The measures, money, hours, roles, customs and words it uses, in order. */
  words: ChapterWord[];
  /** Where God speaks or is named, for the read-along to turn to. */
  god?: { verses: number[] };
  /** Things and ideas the chapter's cues bring their own note for. */
  things: ChapterThing[];
  /** The chapter's scenes, in order, covering it. */
  scenes: ChapterScene[];
  /** Pictures for listening, each over its verses (cue files). */
  pictures: ChapterPicture[];
  /** What the panel turns to at each verse as the chapter is read aloud. */
  cues: Record<number, string>;
  /** The strongest cross-references out of the chapter (OpenBible.info). */
  xrefs: CrossRef[];
  /** The book's own page in Read, when we have written it. */
  book?: ChapterLink;
  /** A painted scene of this chapter, where we have one. */
  scene?: string;
  /** Otherwise an outside picture of it (a painting, statue or manuscript), always cited. */
  media?: BookArtImage;
  /** The first of the chapter's places we have located, for a small chart. */
  map?: LocatorPlace;
};

/** True when a reference touches the given chapter. */
export function touchesChapter(
  ref: string,
  osis: string,
  chapter: number,
): boolean {
  const at = bookIndex(osis) * 1000 + chapter;
  return refSpans(ref).some(([from, to]) => from <= at && at <= to);
}

/**
 * Each reference's chapter spans as book*1000+chapter pairs, parsed once:
 * every chapter page tests every reference in the content (fast pages,
 * 2026-12-13).
 */
const spans = new Map<string, [number, number][]>();
function refSpans(ref: string): [number, number][] {
  let out = spans.get(ref);
  if (!out) {
    out = (parseRef(ref)?.ranges ?? []).map(({ start, end }) => [
      bookIndex(start.book) * 1000 + start.chapter,
      bookIndex(end.book) * 1000 + end.chapter,
    ]);
    spans.set(ref, out);
  }
  return out;
}

/** Our visible entities, keyed by the index id they are joined to. */
function oursByIndexId(): Map<string, Entity> {
  const links = nameLinks();
  const out = new Map<string, Entity>();
  for (const e of getContent().entities) {
    if (!isVisible(e)) continue;
    const to = links[e.id];
    if (to && !out.has(to)) out.set(to, e);
  }
  return out;
}

/**
 * A chapter's links, built once per request: the page and its scenes each ask
 * for them (fast pages, 2026-12-14).
 */
export const chapterLinks = cache(buildChapterLinks);

function buildChapterLinks(osis: string, chapter: number): ChapterLinks {
  const touches = (ref: string) => touchesChapter(ref, osis, chapter);
  const bsb = getChapter("BSB", osis, chapter);
  const text = bsb.verses;
  const versesOf = (refs: string[]) =>
    chapterVerses(refs, osis, chapter, text.at(-1)?.v ?? 0);

  // Cast and places, in order of first appearance.
  const byId = new Map<string, CastMember>();
  const verses = chapterNames(osis, chapter);
  const ours = oursByIndexId();
  const dives = new Map(visibleDives().map((d) => [d.entity, d]));
  const era = chapterEra(osis, chapter);
  for (const v of Object.keys(verses)
    .map(Number)
    .sort((a, b) => a - b)) {
    for (const id of verses[String(v)] ?? []) {
      if (NEVER_UNDERLINED.has(id)) continue;
      const known = byId.get(id);
      if (known) {
        if (known.verses.at(-1) !== v) known.verses.push(v);
        continue;
      }
      const e = nameEntry(id);
      if (!e) continue;
      const own = ours.get(id);
      const links: ChapterLink[] = [];
      if (own) {
        const dive = dives.get(`${own.kind}:${own.id}`);
        if (dive)
          links.push({ href: `/deep-dives/${dive.id}`, title: "Deep dive" });
        if (own.kind === "place")
          links.push({ href: `/atlas?focus=${own.id}`, title: "On the Atlas" });
        links.push({
          href: glossaryListHref(own.name, `${own.kind}-${own.id}`),
          title: "In the glossary",
        });
      }
      byId.set(id, {
        id,
        name: own?.name ?? e.name,
        kind: e.kind,
        about: e.brief ?? e.about,
        verses: [v],
        ...(e.kind === "place" && { within: placeWithin(id, era) }),
        ...(e.kind === "group" && { sort: groupSort(e) }),
        ...(own && { ours: { kind: own.kind, id: own.id, name: own.name } }),
        ...(own && getPortrait(own.portrait)
          ? {
              portrait:
                stagePortrait(`${own.kind}:${own.id}`, osis, chapter, v) ??
                own.portrait,
            }
          : withPortrait(namePortrait(e))),
        links,
      });
    }
  }
  const spoken = spokenOf(
    text,
    verses,
    nameForms,
    (id) => nameEntry(id)?.kind === "place",
  );
  for (const c of byId.values()) {
    const s = spoken.get(c.id);
    if (s) c.spoken = c.verses.filter((v) => s.has(v));
  }
  // a group goes by the word the chapter uses: "Israelites", "Pharisees"
  const plain = text.map((t) => t.text).join(" ");
  for (const c of byId.values())
    if (c.kind === "group" && !c.ours)
      c.name = writtenAs(c.id, plain) ?? c.name;
  const cast = [...byId.values()];

  // Key ideas whose passages touch this chapter.
  const ideas: ChapterLink[] = [];
  let book: ChapterLink | undefined;
  const byBook = visibleIdeasByBook();
  for (const { book: b, ideas: bookIdeas } of byBook) {
    if (b.osis !== osis) continue;
    book = { href: `/read/${b.id}`, title: b.title, note: b.bigIdea };
    for (const k of bookIdeas)
      if ([...k.whereToRead, ...k.tags.passages].some(touches))
        ideas.push({
          href: ideaHref(b.id, k.id),
          title: k.title,
          verses: versesOf([...k.whereToRead, ...k.tags.passages]),
        });
  }
  // Ideas from other books can quote this chapter too (Romans on Abraham).
  for (const { book: b, ideas: bookIdeas } of byBook) {
    if (b.osis === osis) continue;
    for (const k of bookIdeas)
      if (k.tags.passages.some(touches))
        ideas.push({
          href: ideaHref(b.id, k.id),
          title: k.title,
          note: b.title,
        });
  }

  // Path sessions that read it, on every path: one of their ideas, or their map moment.
  const ideaHit = new Set(ideas.map((i) => i.href.split("/").at(-1)!));
  const sessions: ChapterLink[] = visiblePaths().flatMap((path) =>
    path.sessions.flatMap((s, i) =>
      s.ideas.some((id) => ideaHit.has(id)) ||
      (s.seeIt?.ref !== undefined && touches(s.seeIt.ref))
        ? [
            {
              href: `/path/${s.id}`,
              title: s.title,
              note: `${path.title}, step ${i + 1}`,
            },
          ]
        : [],
    ),
  );

  // Atlas journeys with a stop here.
  const journeys: ChapterLink[] = getContent()
    .journeys.filter(isVisible)
    .flatMap((j) => {
      const n = j.stops.findIndex((s) => touches(s.ref));
      return n < 0
        ? []
        : [
            {
              href: `/atlas?journey=${j.id}&stop=${n + 1}`,
              title: j.title,
              note: j.stops[n].note,
            },
          ];
    });

  // The book's key events this chapter tells, for the map.
  const bookId = bookSlug(BOOK_BY_OSIS.get(osis)!);
  const events: ChapterEvent[] = (
    getContent().bookMaps.find((m) => m.book === bookId)?.events ?? []
  )
    .filter((e) => isVisible(e) && touches(e.ref))
    .map((e) => ({
      id: e.id,
      title: e.title,
      text: e.text,
      ref: e.ref,
      verses: versesOf([e.ref]),
      place:
        (e.place ? nameEntry(e.place)?.name : undefined) ?? e.location?.name,
      ...(e.place && { within: placeWithin(e.place, era) }),
    }));

  // Echoes in modern media, oldest work first.
  const echoes: EchoView[] = getContent()
    .echoes.filter((e) => isVisible(e) && e.refs.some(touches))
    .sort((a, b) => a.work.year - b.work.year)
    .map((e) => ({
      id: e.id,
      work: e.work,
      link: e.link,
      text: e.claim.text,
      sources: sourcesById(e.claim.sources).map((s) => ({
        title: s.publisher ? `${s.title} (${s.publisher})` : s.title,
        url: s.url,
      })),
    }));

  const scene = allScenes().find((s) => s.refs.some(touches))?.id;
  const media = scene ? undefined : chapterArt(osis, chapter);
  let map: LocatorPlace | undefined;
  let mapAt: string | undefined;
  for (const c of cast) {
    if (c.kind !== "place" || !c.ours) continue;
    const e = getContent().entities.find(
      (x) => x.kind === "place" && x.id === c.ours!.id,
    );
    if (e?.kind === "place" && e.location) {
      const { lat, lon, confidence } = e.location;
      map = { id: e.id, name: e.name, lat, lon, confidence };
      mapAt = c.id;
      break;
    }
  }

  const cues = chapterCues(bookId, chapter);
  const god = godVerses(osis, chapter, text);
  const lastVerse = text.at(-1)?.v ?? 0;
  const scenes: ChapterScene[] = cues.scenes.length
    ? cues.scenes.flatMap((sc) => {
        const vs = cueVerses(sc.at);
        if (!vs?.length) return [];
        const at = sc.place ? nameEntry(sc.place) : undefined;
        return [
          {
            from: vs[0],
            to: vs.at(-1)!,
            title: sc.title,
            ...(at && {
              place: {
                id: sc.place!,
                name: at.name,
                within: placeWithin(sc.place!, era),
              },
            }),
            ...(sc.cast?.length && { cast: sc.cast }),
            ...(sc.notes?.length && {
              notes: sc.notes.map((n) => ({
                from: cueVerses(n.at)?.[0] ?? vs[0],
                text: n.text,
              })),
            }),
          },
        ];
      })
    : headingScenes(bsb.headings ?? [], lastVerse);

  return {
    ...(scene && { scene }),
    ...(god.length > 0 && { god: { verses: god } }),
    things: cues.things,
    cues: cues.byVerse,
    scenes,
    pictures: cues.pictures.flatMap((p) => {
      const vs = cueVerses(p.at);
      return vs?.length && (p.image.status === "approved" || SHOW_DRAFTS)
        ? [{ from: vs[0], to: vs.at(-1)!, image: p.image }]
        : [];
    }),
    ...(media && { media }),
    ...(map && { map }),
    bookId,
    chapter,
    ...(mapAt && { mapAt }),
    events,
    people: cast.filter((c) => c.kind !== "place"),
    places: cast.filter((c) => c.kind === "place"),
    ideas,
    sessions,
    journeys,
    echoes,
    words: chapterWords(osis, chapter),
    xrefs: chapterXrefs(osis, chapter),
    ...(book && { book }),
  };
}

/** The form of a name the text writes, a plural included. */
function writtenAs(id: string, text: string): string | undefined {
  for (const form of nameForms(id)) {
    const at = text.match(
      new RegExp(
        `(?<![\\p{L}\\p{N}])${form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:s|es|ites?)?(?![\\p{L}\\p{N}])`,
        "u",
      ),
    );
    if (at) return at[0];
  }
  return undefined;
}

/**
 * What sort of group (Rob, 2026-12-07: "Pharisees or Israelites ... work
 * group or I guess ethnicity, that's another categorization"), read from the
 * index's own line on it.
 */
export function groupSort(e: Pick<NameEntry, "id" | "about">): string {
  const a = e.about ?? "";
  if (e.id === "israel") return "A people";
  if (/\btribe\b/i.test(a)) return "A tribe";
  if (/^Religious group/i.test(a)) return "A religious party";
  if (/^Religious category/i.test(a)) return "A vow";
  if (/^Political group/i.test(a)) return "A political party";
  if (/^Philosophical/i.test(a)) return "A school of thought";
  if (/^Scribal/i.test(a)) return "A family of scribes";
  if (/^(Warriors|A military)/i.test(a)) return "Fighting men";
  if (/^Group of Jews/i.test(a)) return "A synagogue";
  return "A people";
}

/** One scene per section heading; verses before the first make their own. */
function headingScenes(
  headings: Array<{ before: number; text: string }>,
  last: number,
): ChapterScene[] {
  const starts = headings.filter(
    (h, i, a) => a.findIndex((x) => x.before === h.before) === i,
  );
  const out: ChapterScene[] = [];
  if (!starts.length || starts[0].before > 1)
    out.push({ from: 1, to: (starts[0]?.before ?? last + 1) - 1 });
  starts.forEach((h, i) =>
    out.push({
      from: h.before,
      to: (starts[i + 1]?.before ?? last + 1) - 1,
      title: h.text,
    }),
  );
  return out.filter((sc) => sc.to >= sc.from);
}

const withPortrait = (id: string | undefined) => (id ? { portrait: id } : {});

/** The Then & Now entries a chapter's BSB text uses, by first appearance. */
function chapterWords(osis: string, chapter: number): ChapterWord[] {
  const entries = once("visibleReference", () =>
    frozen(getContent().reference.filter(isVisible)),
  );
  const found = new Map<string, ChapterWord>();
  for (const v of getChapter("BSB", osis, chapter).verses) {
    if (!v.text) continue;
    for (const m of findTerms(v.text, entries)) {
      const known = found.get(m.entry);
      if (known) {
        if (known.verses.at(-1) !== v.v) known.verses.push(v.v);
        continue;
      }
      const t = entries.find((e) => e.id === m.entry)!;
      found.set(t.id, {
        id: t.id,
        term: t.term,
        kind: THEN_NOW_KIND_LABEL[t.kind],
        summary: t.summary,
        verses: [v.v],
      });
    }
  }
  return [...found.values()];
}

/** The verses of a chapter that any of the references cover, in order. */
export function chapterVerses(
  refs: string[],
  osis: string,
  chapter: number,
  last: number,
): number[] {
  const at = bookIndex(osis) * 1000 + chapter;
  const out = new Set<number>();
  for (const ref of refs)
    for (const { start, end } of parseRef(ref)?.ranges ?? []) {
      const a = bookIndex(start.book) * 1000 + start.chapter;
      const b = bookIndex(end.book) * 1000 + end.chapter;
      if (a > at || b < at) continue;
      const from = a < at ? 1 : Math.max(1, start.verse || 1);
      const to = b > at ? last : end.verse || last;
      for (let v = from; v <= Math.min(to, last); v++) out.add(v);
    }
  return [...out].sort((x, y) => x - y);
}

/** God's name as the BSB writes it: not "god" or "gods", nor "lord" (a man's title). */
const GOD = /\b(?:God|LORD|GOD)\b/;

/** The verses where God is named or speaks (the dialogue tags' "lord"). */
function godVerses(
  osis: string,
  chapter: number,
  verses: { v: number; text?: string }[],
): number[] {
  const out = new Set(
    verses.filter((v) => v.text && GOD.test(v.text)).map((v) => v.v),
  );
  for (const q of tagged(osis, chapter)?.quotes ?? [])
    if (q.who === "lord") for (let v = q.from[0]; v <= q.to[0]; v++) out.add(v);
  return [...out].sort((a, b) => a - b);
}
