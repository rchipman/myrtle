/**
 * What the rest of Myrtle has to say about one chapter of the Bible: the
 * reader's side panel. Its cast and places in order of appearance (from the
 * names index), and links out to our key ideas, Path sessions, Atlas journeys
 * and places, and deep dives that cover the chapter, so reading the Bible and
 * exploring Myrtle are one place, not two.
 */
import "server-only";
import { BOOK_BY_OSIS, bookIndex, bookSlug } from "@/lib/bible/books";
import { parseRef } from "@/lib/bible/reference";
import { chapterXrefs, type CrossRef } from "@/lib/bible/xrefs";
import { getChapter } from "@/lib/bible/text";
import { findTerms, THEN_NOW_KIND_LABEL } from "@/lib/then-now";
import {
  chapterNames,
  nameEntry,
  nameLinks,
  NEVER_UNDERLINED,
  type NameEntry,
} from "@/lib/bible/names";
import type { LocatorPlace } from "@/components/myrtle/chart-locator";
import { getPortrait, nameStandInKind, standIn } from "@/lib/art";
import { allScenes } from "@/lib/scenes";
import { chapterArt } from "@/lib/chapter-art";
import { isVisible } from "./load";
import { visiblePaths } from "./paths";
import type { BookArtImage, Echo, Entity } from "./schema";
import {
  getContent,
  sourcesById,
  visibleDives,
  visibleIdeasByBook,
} from "./site-content";

export type ChapterLink = { href: string; title: string; note?: string };

export type CastMember = {
  id: string;
  name: string;
  kind: NameEntry["kind"];
  /** One line on who or what this is. */
  about?: string;
  /** Verses of this chapter that name them. */
  verses: number[];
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
};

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
  const parsed = parseRef(ref);
  if (!parsed) return false;
  const at = bookIndex(osis) * 1000 + chapter;
  return parsed.ranges.some(
    ({ start, end }) =>
      bookIndex(start.book) * 1000 + start.chapter <= at &&
      at <= bookIndex(end.book) * 1000 + end.chapter,
  );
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

export function chapterLinks(osis: string, chapter: number): ChapterLinks {
  const touches = (ref: string) => touchesChapter(ref, osis, chapter);

  // Cast and places, in order of first appearance.
  const byId = new Map<string, CastMember>();
  const verses = chapterNames(osis, chapter);
  const ours = oursByIndexId();
  const dives = new Map(visibleDives().map((d) => [d.entity, d]));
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
          href: `/glossary#${own.kind}-${own.id}`,
          title: "In the glossary",
        });
      }
      byId.set(id, {
        id,
        name: own?.name ?? e.name,
        kind: e.kind,
        about: e.brief ?? e.about,
        verses: [v],
        ...(own && { ours: { kind: own.kind, id: own.id, name: own.name } }),
        ...(own && getPortrait(own.portrait)
          ? { portrait: own.portrait }
          : withPortrait(standIn(nameStandInKind(e)))),
        links,
      });
    }
  }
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
        ideas.push({ href: `/read/${b.id}/${k.id}`, title: k.title });
  }
  // Ideas from other books can quote this chapter too (Romans on Abraham).
  for (const { book: b, ideas: bookIdeas } of byBook) {
    if (b.osis === osis) continue;
    for (const k of bookIdeas)
      if (k.tags.passages.some(touches))
        ideas.push({
          href: `/read/${b.id}/${k.id}`,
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
    .map((e) => ({ id: e.id, title: e.title, text: e.text, ref: e.ref }));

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

  return {
    ...(scene && { scene }),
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

const withPortrait = (id: string | undefined) => (id ? { portrait: id } : {});

/** The Then & Now entries a chapter's BSB text uses, by first appearance. */
function chapterWords(osis: string, chapter: number): ChapterWord[] {
  const entries = getContent().reference.filter(isVisible);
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
