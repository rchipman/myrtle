/**
 * One book on the Atlas, to follow chapter by chapter: every place it names
 * that the index of names has located (data/names/, STEPBible and OpenBible),
 * the chapters and verses that name each, and the book's key events
 * (content/books/<id>/map.json) pinned where they happened. Built per book and
 * served as JSON (/atlas/book/<id>), so the Atlas loads only the one it shows.
 */
import "server-only";
import { BOOKS, bookSlug, type BookInfo } from "@/lib/bible/books";
import {
  chapterNames,
  nameEntry,
  nameLinks,
  nameVerseCount,
} from "@/lib/bible/names";
import { pinSize, placeSizes } from "@/lib/atlas";
import { formatRef, parseRef } from "@/lib/bible/reference";
import { getChapter } from "@/lib/bible/text";
import { isVisible } from "@/lib/content/load";
import { getContent } from "@/lib/content/site-content";
import type {
  AtlasBook,
  AtlasBookEvent,
  AtlasBookPlace,
  AtlasBookRef,
} from "@/components/atlas/types";

/** The book a Myrtle id names ("genesis"), if any. */
export const bookById = (id: string): BookInfo | undefined =>
  BOOKS.find((b) => bookSlug(b) === id);

/** Every book, for the Atlas's chooser: its key events say how far it's been taken. */
export function atlasBookRefs(): AtlasBookRef[] {
  const events = new Map(
    getContent().bookMaps.map((m) => [
      m.book,
      m.events.filter(isVisible).length,
    ]),
  );
  const ours = new Set(getContent().books.map((b) => b.id));
  return BOOKS.map((b) => ({
    id: bookSlug(b),
    name: b.name,
    chapters: b.chapters,
    events: events.get(bookSlug(b)) ?? 0,
    ours: ours.has(bookSlug(b)),
  }));
}

/** Our own places, by the index id they link to. */
function ownPlaces(): Map<string, string> {
  const links = nameLinks();
  const out = new Map<string, string>();
  for (const e of getContent().entities)
    if (e.kind === "place" && isVisible(e) && links[e.id])
      out.set(links[e.id], e.id);
  return out;
}

export function atlasBook(id: string): AtlasBook | null {
  const book = bookById(id);
  if (!book) return null;
  const ours = ownPlaces();
  const mine = new Map(
    getContent().entities.flatMap((e) =>
      e.kind === "place" ? [[e.id, e] as const] : [],
    ),
  );
  const places = new Map<string, AtlasBookPlace>();
  const heads: string[] = [];
  for (let ch = 1; ch <= book.chapters; ch++) {
    heads.push(getChapter("BSB", book.osis, ch).headings?.[0]?.text ?? "");
    for (const [v, ids] of Object.entries(chapterNames(book.osis, ch)))
      for (const nid of ids) {
        const e = nameEntry(nid);
        if (e?.kind !== "place") continue;
        // a place we have written up pins where its entry says, as on the
        // Atlas, or not at all (Rob, 2026-12-08, of Tarshish on one map and
        // not the other: "id think it would be the same")
        const own = ours.has(nid) ? mine.get(ours.get(nid)!) : undefined;
        const at = ours.has(nid) ? own?.location : e.location;
        if (!at || at.confidence === "unknown") continue;
        let p = places.get(nid);
        if (!p) {
          p = {
            id: nid,
            name: e.name,
            lat: at.lat,
            lon: at.lon,
            confidence: at.confidence,
            ...(e.brief && { brief: e.brief }),
            ...(ours.has(nid) && { ours: ours.get(nid) }),
            verses: {},
            // our places as the Atlas sizes them; the rest by their verses
            size:
              (ours.has(nid) && placeSizes().get(ours.get(nid)!)) ||
              pinSize(nameVerseCount(nid), 0),
          };
          places.set(nid, p);
        }
        (p.verses[ch] ??= []).push(Number(v));
      }
  }
  for (const p of places.values())
    for (const vs of Object.values(p.verses)) vs.sort((a, b) => a - b);

  const map = getContent().bookMaps.find((m) => m.book === id);
  const events: AtlasBookEvent[] = [];
  for (const e of (map?.events ?? []).filter(isVisible)) {
    const ref = parseRef(e.ref);
    if (!ref || ref.osis !== book.osis) continue;
    const at = e.place ? nameEntry(e.place) : undefined;
    const spot = e.location
      ? {
          name: e.location.name,
          lat: e.location.lat,
          lon: e.location.lon,
          confidence: e.location.confidence,
        }
      : at?.location
        ? {
            name: at.name,
            lat: at.location.lat,
            lon: at.location.lon,
            confidence: at.location.confidence,
          }
        : null;
    if (!spot) continue;
    events.push({
      id: e.id,
      title: e.title,
      kind: e.kind,
      text: e.text,
      ref: e.ref,
      refLabel: formatRef(ref),
      chapter: ref.ranges[0].start.chapter,
      ...(e.place && { place: e.place }),
      ...spot,
    });
  }
  events.sort(
    (a, b) =>
      a.chapter - b.chapter ||
      (parseRef(a.ref)!.ranges[0].start.verse ?? 0) -
        (parseRef(b.ref)!.ranges[0].start.verse ?? 0),
  );
  return {
    id,
    osis: book.osis,
    name: book.name,
    chapters: book.chapters,
    heads,
    places: [...places.values()],
    events,
  };
}
