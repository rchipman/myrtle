/**
 * What the Read shelf and an opened book need, built from loaded content:
 * every one of the 66 books as a spine, and a written book's two pages.
 */
import { swapPart, type SwapFields } from "@/components/myrtle/art-swap";
import { BOOKS } from "@/lib/bible/books";
import { bookArt, type ArtSlot } from "@/lib/book-art";
import { canonGenre, GENRE_LABEL, spineSize, type Genre } from "./read";
import { GENRES, type Book, type Certainty, type KeyIdea } from "./schema";
import { formatRef } from "@/lib/bible/reference";
import { getPortrait } from "@/lib/art";
import { BOOK_BY_OSIS, bookSlug } from "@/lib/bible/books";
import { getChapter } from "@/lib/bible/text-core";
import { getContent, visibleBooks, visibleIdeas } from "./site-content";

export type OpenBook = {
  id: string;
  /** The book's OSIS id, for the reader: "Deut". */
  osis: string;
  title: string;
  draft: boolean;
  genre: string;
  bigIdea: string;
  readingMinutes: number;
  hero?: ArtSlot;
  context: Array<{
    label: string;
    text: string;
    certainty: Certainty;
    art?: ArtSlot;
  }>;
  ideas: Array<{ id: string; title: string }>;
  /** The people and places the ideas tag, most often first. */
  people: CastMember[];
  places: CastMember[];
  /** The stories told, in book order, under the book's parts. */
  parts: Array<{
    id: string;
    title: string;
    range: string;
    stories: Story[];
  }>;
};

export type CastMember = {
  id: string;
  name: string;
  summary: string;
  /** Portrait id when there is art; else a lettered placeholder. */
  portrait?: string;
  /** How many of the book's ideas mention them. */
  count: number;
  /** Where they first appear: focus reading opens there. */
  first: { id: string; title: string };
};

export type Story = {
  id: string;
  title: string;
  /** The passage the idea tells, formatted ("Genesis 12:1–9"). */
  passage: string;
  people: Array<{ id: string; name: string; portrait?: string }>;
};

export type ShelfBook = {
  osis: string;
  name: string;
  size: { height: number; width: number };
  /** Present when Myrtle has written the book: its id. */
  id?: string;
  /** The book's slug in the reader's progress ("1-samuel"). */
  slug: string;
  chapters: number;
  /** For the spine's hover card: who and what the book's ideas turn on. */
  people: string[];
  themes: string[];
  /** The book's key ideas in order, to count the cards read and find the next. */
  ideas: Array<{ id: string; title: string }>;
  /** The book's cover picture, if it has one (or its era sketch). */
  cover?: {
    src: string;
    alt: string;
    focus?: [number, number];
    /** An artwork with nudity, and the picture shown when the reader hides it. */
    nudity?: true;
    swap?: SwapFields;
  };
};

export type ShelfGroup = { genre: Genre; label: string; books: ShelfBook[] };

const CONTEXT: Array<[label: string, key: keyof Book["context"]]> = [
  ["Author", "author"],
  ["Written for", "audience"],
  ["Setting", "setting"],
  ["Written", "date"],
  ["Earliest copies", "manuscripts"],
];

export function shelfGroups(): ShelfGroup[] {
  const written = new Map(visibleBooks().map((b) => [b.osis, b]));
  const shelf = BOOKS.map((info): ShelfBook => {
    const b = written.get(info.osis);
    const ideas = b ? visibleIdeas(b.id) : [];
    return {
      osis: info.osis,
      name: info.name,
      size: spineSize(info.chapters),
      id: b?.id,
      slug: bookSlug(info),
      chapters: info.chapters,
      people: b
        ? cast(ideas, "person", appearsIn(b))
            .slice(0, 4)
            .map((p) => p.name)
        : [],
      themes: b ? topThemes(b, ideas) : [],
      ideas: ideas.map((i) => ({ id: i.id, title: i.title })),
      cover: coverOf(bookSlug(info)),
    };
  });
  return GENRES.map((genre) => ({
    genre,
    label: GENRE_LABEL[genre],
    books: shelf.filter((s) => canonGenre(s.osis) === genre),
  }));
}

export function openBook(b: Book): OpenBook {
  const ideas = visibleIdeas(b.id);
  const inBook = appearsIn(b);
  return {
    id: b.id,
    osis: b.osis,
    title: b.title,
    draft: b.status === "draft",
    genre: GENRE_LABEL[b.genre],
    bigIdea: b.bigIdea,
    readingMinutes: b.readingMinutes,
    hero: bookArt(b.id, "hero"),
    context: CONTEXT.flatMap(([label, key]) => {
      const c = b.context[key];
      return c
        ? [
            {
              label,
              text: c.text,
              certainty: c.certainty,
              art: bookArt(b.id, key),
            },
          ]
        : [];
    }),
    ideas: ideas.map((i) => ({ id: i.id, title: i.title })),
    people: cast(ideas, "person", inBook),
    places: cast(ideas, "place", inBook),
    parts: b.arcs.flatMap((a) => {
      const stories = ideas
        .filter((i) => i.arc === a.id)
        .map((i) => ({
          id: i.id,
          title: i.title,
          passage: formatRef(i.tags.passages[0] ?? i.whereToRead[0]),
          people: i.tags.people.flatMap((id) => {
            const e = entity("person", id);
            return e && inBook(e)
              ? [{ id, name: e.name, portrait: portraitOf(e.portrait) }]
              : [];
          }),
        }));
      return stories.length > 0
        ? [{ id: a.id, title: a.title, range: formatRef(a.range), stories }]
        : [];
    }),
  };
}

/** The themes the book and its ideas tag most, up to three. */
function topThemes(b: Book, ideas: KeyIdea[]): string[] {
  const count = new Map<string, number>();
  for (const id of [...b.tags.themes, ...ideas.flatMap((i) => i.tags.themes)])
    count.set(id, (count.get(id) ?? 0) + 1);
  const names = new Map(
    getContent()
      .entities.filter((e) => e.kind === "theme")
      .map((e) => [e.id, e.name]),
  );
  return [...count]
    .sort((x, y) => y[1] - x[1])
    .flatMap(([id]) => (names.has(id) ? [names.get(id)!] : []))
    .slice(0, 3);
}

function entity(kind: "person" | "place", id: string) {
  return getContent().entities.find((e) => e.kind === kind && e.id === id);
}

type Entity = { kind: string; id: string; name: string; aliases: string[] };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Whether a person or place belongs in this book's cast. An idea also tags
 * who it points to elsewhere (Jesus quoting "love your neighbor" in
 * Leviticus), so a tagged entity counts only if the book's own tags list it
 * or the book's text names it: its name, an alias, or (for a person) the
 * first word of the name ("Mary", "John"). Text is the BSB.
 */
function appearsIn(b: Book): (e: Entity) => boolean {
  const own = new Set([
    ...b.tags.people.map((id) => `person:${id}`),
    ...b.tags.places.map((id) => `place:${id}`),
  ]);
  let text: string | undefined;
  const bookText = () => {
    if (text === undefined) {
      const chapters = BOOK_BY_OSIS.get(b.osis)?.chapters ?? 0;
      const parts: string[] = [];
      for (let c = 1; c <= chapters; c++)
        for (const v of getChapter("BSB", b.osis, c).verses)
          if (v.text) parts.push(v.text);
      text = parts.join(" ");
    }
    return text;
  };
  return (e) => {
    if (own.has(`${e.kind}:${e.id}`)) return true;
    const names = [e.name, ...e.aliases];
    if (e.kind === "person") names.push(e.name.split(/[ ,]/)[0]);
    return names.some((n) => new RegExp(`\\b${escape(n)}\\b`).test(bookText()));
  };
}

/** A portrait id only when the art exists. */
function portraitOf(id: string | undefined) {
  return getPortrait(id) ? id : undefined;
}

/** Who (or where) the book's ideas tag, most mentioned first, ties in order of appearance. */
function cast(
  ideas: KeyIdea[],
  kind: "person" | "place",
  inBook: (e: Entity) => boolean,
): CastMember[] {
  const seen = new Map<string, CastMember>();
  for (const idea of ideas) {
    const ids = kind === "person" ? idea.tags.people : idea.tags.places;
    for (const id of ids) {
      const known = seen.get(id);
      if (known) {
        known.count++;
        continue;
      }
      const e = entity(kind, id);
      if (!e || !inBook(e)) continue;
      seen.set(id, {
        id,
        name: e.name,
        summary: e.summary,
        portrait: portraitOf(e.portrait),
        count: 1,
        first: { id: idea.id, title: idea.title },
      });
    }
  }
  return [...seen.values()].sort((a, b) => b.count - a.count);
}

/** A theme or person that runs through several books, for the Read page. */
export type Thread = {
  /** The glossary anchor: "theme-covenant", "person-abraham". */
  key: string;
  name: string;
  summary: string;
  portrait?: string;
  /** The written books it runs through, in Bible order. */
  books: Array<{ id: string; name: string }>;
};

/**
 * The themes and people that run through the most written books (then the
 * most ideas), up to `n` of each. A person counts in a book only if the book
 * itself has them (appearsIn), as in the book's cast.
 */
export function threads(n = 8): { themes: Thread[]; people: Thread[] } {
  const order = new Map(BOOKS.map((b, i) => [b.osis, i]));
  const books = [...visibleBooks()].sort(
    (a, b) => (order.get(a.osis) ?? 0) - (order.get(b.osis) ?? 0),
  );
  const tally = new Map<string, { books: Map<string, string>; n: number }>();
  const add = (key: string, b: Book, by = 1) => {
    const t = tally.get(key) ?? { books: new Map(), n: 0 };
    t.books.set(b.id, BOOK_BY_OSIS.get(b.osis)?.name ?? b.title);
    t.n += by;
    tally.set(key, t);
  };
  for (const b of books) {
    const ideas = visibleIdeas(b.id);
    for (const id of [...b.tags.themes, ...ideas.flatMap((i) => i.tags.themes)])
      add(`theme-${id}`, b);
    for (const p of cast(ideas, "person", appearsIn(b)))
      add(`person-${p.id}`, b, p.count);
  }
  const entities = new Map(
    getContent().entities.map((e) => [`${e.kind}-${e.id}`, e]),
  );
  const top = (kind: "theme" | "person") =>
    [...tally]
      .filter(([key]) => key.startsWith(`${kind}-`) && entities.has(key))
      .sort((x, y) => y[1].books.size - x[1].books.size || y[1].n - x[1].n)
      .slice(0, n)
      .map(([key, t]): Thread => {
        const e = entities.get(key)!;
        return {
          key,
          name: e.name,
          summary: e.summary,
          portrait: kind === "person" ? portraitOf(e.portrait) : undefined,
          books: [...t.books].map(([id, name]) => ({ id, name })),
        };
      });
  return { themes: top("theme"), people: top("person") };
}

/** A book's cover picture, for small thumbnails: src, alt and focus, and its nudity swap. */
export function coverOf(slug: string): ShelfBook["cover"] {
  const img = bookArt(slug, "hero")?.image;
  return img
    ? { src: img.src, alt: img.alt, focus: img.focus, ...swapPart(img) }
    : undefined;
}
