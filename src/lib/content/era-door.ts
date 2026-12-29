/**
 * An era's front door (Rob, 2026-12-08: the story ribbon's eras open these,
 * "era front door", never "deep dive"): everything the site already knows
 * about one stretch of the story, gathered in one place. Only the era's
 * title, dek, In short and quick facts are written for it
 * (content/era-doors.json); the rest comes from the books, their ideas and
 * pictures, the Atlas and the world events. Server only.
 */
import { ideaHref } from "@/lib/idea-href";
import "server-only";
import { elsewhere } from "@/lib/content/elsewhere";
import { z } from "zod";
import doors from "../../../content/era-doors.json";
import { atlasMoments, atlasPlaces } from "@/lib/atlas";
import { BORDER_YEARS } from "@/lib/borders";
import { glossaryKey } from "@/lib/glossary";
import { ideaPageArt } from "@/lib/idea-art";
import { bookArt } from "@/lib/book-art";
import { isVisible } from "@/lib/content/load";
import { canonGenre } from "@/lib/content/read";
import { byWhen, onTimeline, storyBook } from "@/lib/content/era-timeline";
import {
  getContent,
  sourcesById,
  toEntityView,
  visibleArcs,
  visibleBooks,
} from "@/lib/content/site-content";
import { ERAS, ERA_YEARS, type EraId } from "@/lib/story";
import { shelfGroups } from "@/lib/content/shelf";
import { formatRef } from "@/lib/bible/reference";

const Door = z.object({
  title: z.string(),
  dek: z.string(),
  hero: z.object({ src: z.string(), alt: z.string() }).optional(),
  short: z.array(z.string().min(20)).min(1).max(3),
  stats: z
    .array(
      z.object({ value: z.string(), label: z.string(), source: z.string() }),
    )
    .max(5)
    .default([]),
  status: z.enum(["draft", "approved"]),
});
/** The words over the list of eras, /eras. */
const Timeline = z.object({
  title: z.string(),
  kicker: z.string(),
  dek: z.string(),
  short: z.array(z.string().min(20)).min(1).max(3),
  status: z.enum(["draft", "approved"]),
});
const parsed = z
  .object({
    timeline: Timeline,
    eras: z.partialRecord(z.enum(ERAS.map((e) => e.id)), Door),
  })
  .parse(doors);

/** Eras with a front door written, in story order. */
export function eraDoorIds(): EraId[] {
  return ERAS.map((e) => e.id).filter((id) => {
    const d = parsed.eras[id];
    return d && isVisible(d);
  });
}

/** "About 930 to 586 BC": the era's rough span, always "about". */
export function eraSpan(era: EraId) {
  const y = ERA_YEARS[era];
  if (!y) return undefined;
  const [from, to] = y;
  return to < 0
    ? `About ${-from} to ${-to} BC`
    : from < 0
      ? `About ${-from} BC to AD ${to}`
      : `About AD ${from} to ${to}`;
}

/**
 * The Bible timeline (/eras): its words, and each era with a front door as
 * one row. Light: none of the gathering eraDoor does. Up whenever an era page
 * is, since every era page links back to it; its own words only once visible.
 */
export function bibleTimeline() {
  const ids = eraDoorIds();
  if (!ids.length) return undefined;
  const words = isVisible(parsed.timeline)
    ? parsed.timeline
    : { ...parsed.timeline, dek: "The Bible's eras, in order.", short: [] };
  return {
    ...words,
    eras: ids.map((id) => {
      const { title, dek, hero } = parsed.eras[id]!;
      return {
        id,
        title,
        dek,
        picture: hero?.src,
        // Creation alone has no years (ERA_YEARS); it says so, and where it is told
        when: eraSpan(id) ?? "No dates given · Genesis 1–11",
        href: `/eras/${id}`,
      };
    }),
  };
}

export function eraDoor(era: EraId) {
  const door = parsed.eras[era];
  if (!door || !isVisible(door)) return undefined;
  const at = ERAS.findIndex((e) => e.id === era);
  const label = ERAS[at].label;
  const years = ERA_YEARS[era];

  // the parts of each book set in this era, with their ideas
  const parts = visibleBooks().flatMap((book) =>
    visibleArcs(book.id)
      .filter(({ arc }) => (arc.era ?? book.storyPlace) === era)
      .map(({ arc, ideas }) => ({ book, arc, ideas })),
  );
  const books = [...new Set(parts.map((p) => p.book))].map((book) => ({
    id: book.id,
    osis: book.osis,
    title: book.title,
    href: `/read/${book.id}`,
    genre: canonGenre(book.osis),
    art: bookArt(book.id, "hero")?.image,
    parts: parts
      .filter((p) => p.book === book)
      .map((p) => ({ title: p.arc.title, range: p.arc.range })),
  }));

  // the shelf, with only this era's books on it
  const osis = new Set(parts.map((p) => p.book.osis));
  const shelf = shelfGroups()
    .map((g) => ({ ...g, books: g.books.filter((b) => osis.has(b.osis)) }))
    .filter((g) => g.books.length > 0);

  // each book's deck of the key ideas set in this era
  const decks = books.flatMap((b) => {
    const mine = parts
      .filter((p) => p.book.id === b.id)
      .flatMap((p) => p.ideas);
    if (mine.length === 0) return [];
    const pic =
      mine
        .map((i) => ideaPageArt(b.id, i.id).find((s) => s.image)?.image)
        .find(Boolean) ?? b.art;
    return [
      {
        id: b.id,
        title: b.title,
        href: b.href,
        ideas: mine.map((i) => ({
          id: i.id,
          title: i.title,
          href: ideaHref(b.id, i.id),
        })),
        art: pic && { src: pic.src, focus: (pic.focus?.[0] ?? 0.5) * 100 },
      },
    ];
  });

  // key ideas with a real picture, a few per book so one book can't fill it
  const ideas = parts
    .flatMap(({ book, ideas }) =>
      ideas.map((idea) => ({
        id: idea.id,
        title: idea.title,
        summary: idea.card?.summary,
        book: book.title,
        href: ideaHref(book.id, idea.id),
        image: ideaPageArt(book.id, idea.id).find((s) => s.image)?.image,
      })),
    )
    .filter((i) => i.image);
  const perBook = new Map<string, number>();
  const pictured = ideas.filter((i) => {
    const n = perBook.get(i.book) ?? 0;
    perBook.set(i.book, n + 1);
    return n < 3;
  });

  // the people and places its ideas name most
  const counts = new Map<string, number>();
  for (const { ideas } of parts)
    for (const i of ideas)
      for (const [kind, ids] of [
        ["person", i.tags.people],
        ["place", i.tags.places],
      ] as const)
        for (const id of ids)
          counts.set(`${kind}:${id}`, (counts.get(`${kind}:${id}`) ?? 0) + 1);
  const entities = getContent().entities.filter(isVisible);
  const ranked = (kind: "person" | "place", n: number) =>
    [...counts]
      .filter(([k]) => k.startsWith(`${kind}:`))
      .sort((a, b) => b[1] - a[1])
      .flatMap(([k]) => {
        const e = entities.find((x) => `${x.kind}:${x.id}` === k);
        return e
          ? [
              {
                ...toEntityView(e, era),
                href: `/glossary/${glossaryKey(e.kind, e.id)}`,
                then: e.sheet?.eras?.[era],
              },
            ]
          : [];
      })
      // God runs through every era, and Jesus comes in through the
      // prophecies read as about him: neither is this era's cast
      .filter((e) => !["lord", "god", "jesus"].includes(e.id))
      .slice(0, n);

  // places on the map: those its ideas name, sized by how often
  const mapPlaces = atlasPlaces()
    .filter((p) => p.at && p.appears.some((a) => a.era === era))
    .map((p) => ({
      name: p.name,
      lat: p.at!.lat,
      lon: p.at!.lon,
      weight: p.appears.filter((a) => a.era === era).length,
      size: p.size,
      href: `/glossary/${glossaryKey("place", p.id)}`,
    }));

  // the story in time order: the history books' parts set in it (Kings,
  // say) and the prophets' parts that narrate its events (Jeremiah's
  // siege); the other books are the voices heard along the way
  const told = (p: (typeof parts)[number]) => storyBook(p.book.osis);
  const timeline = byWhen(
    parts.filter((p) => onTimeline(p.book.osis, p.arc)),
    (p) => p.arc.when,
  );
  const story = timeline.map(({ book, arc, ideas }) => {
    const pics = ideas.flatMap(
      (i) => ideaPageArt(book.id, i.id).find((s) => s.image)?.image ?? [],
    );
    // a prophet's book is in The voices too, with its own picture: the
    // timeline row takes another where the part has one
    const voice = storyBook(book.osis)
      ? undefined
      : decks.find((d) => d.id === book.id)?.art?.src;
    return {
      id: `${book.id}-${arc.id}`,
      title: arc.title,
      summary: arc.summary,
      book: book.title,
      range: formatRef(arc.range),
      // the part's first picture, for its medallion on the timeline
      image: pics.find((p) => p.src !== voice) ?? pics[0],
      href: `/read/${book.id}#arc-${arc.id}`,
    };
  });
  const voices = books.filter(
    (b) => !parts.some((p) => p.book.id === b.id && told(p)),
  );
  const moments = atlasMoments().filter((m) => m.era === era);

  // the world in the same years (Rob, 2026-12-12: on a numbered map)
  const world = elsewhere(years);

  const prev = at > 0 ? ERAS[at - 1] : undefined;
  const next = at < ERAS.length - 1 ? ERAS[at + 1] : undefined;
  const linkTo = (e?: (typeof ERAS)[number]) =>
    e && {
      id: e.id,
      label: e.label,
      href: eraDoorIds().includes(e.id)
        ? `/eras/${e.id}`
        : `/atlas?era=${e.id}`,
    };

  return {
    era,
    label,
    ...door,
    span: eraSpan(era),
    // the cover, shaped like a book's so BookArt draws it the same way
    cover: door.hero && {
      brief: door.hero.alt,
      image: {
        src: door.hero.src,
        alt: door.hero.alt,
        title: `A sketch of ${door.title.replace(/^The /, "the ")}, standing in until a painting is chosen`,
        credit: "Myrtle, AI-assisted sketch (Gemini)",
        sourceUrl: "https://myrtlebible.org/how-we-built-this",
        focus: [0.5, 0.35] as [number, number],
        status: "draft" as const,
      },
    },
    years,
    borderYear: BORDER_YEARS[era],
    sources: sourcesById([...new Set(door.stats.map((s) => s.source))]),
    books,
    shelf,
    decks,
    story,
    voices,
    ideas: pictured.slice(0, 9),
    people: ranked("person", 12),
    places: ranked("place", 8),
    mapPlaces,
    moments,
    world,
    prev: linkTo(prev),
    next: linkTo(next),
    index: at,
  };
}

export type EraDoor = NonNullable<ReturnType<typeof eraDoor>>;

/**
 * The parts of the Bible's story that took place while a power lasted, for
 * its sheet's "Meanwhile in the Bible's story" (Rob, 2026-12-12): each era
 * whose span meets its years, with the era's span and its one-line dek.
 */
export function erasDuring(years: { from: number; to: number }) {
  return ERAS.flatMap(({ id, label }) => {
    const y = ERA_YEARS[id];
    const door = parsed.eras[id];
    if (!y || y[0] > years.to || y[1] < years.from) return [];
    return [
      {
        id,
        label,
        span: eraSpan(id)!,
        dek: door && isVisible(door) ? door.dek : undefined,
        href: door && isVisible(door) ? `/eras/${id}` : undefined,
      },
    ];
  });
}
