/**
 * Where else the Bible names someone or somewhere, from the index of names
 * (data/names/verses/): every chapter of every book that mentions an entry.
 * Built once on the server by reading the 66 books' verse files, then kept.
 * Also: the Path steps and Atlas journeys that feature one of our own people
 * or places, for the reader's side panel.
 */
import "server-only";
import { BOOKS } from "@/lib/bible/books";
import { bibleHref } from "@/lib/bible/bible-href";
import { chapterNames } from "@/lib/bible/names";
import type { EraId } from "@/lib/story";
import { isVisible } from "./load";
import { visiblePaths } from "./paths";
import { getContent } from "./site-content";
import { touchesChapter } from "./chapter-links";

/** Name id → book (OSIS) → the chapters naming it, in Bible order. */
let reach: Map<string, Map<string, number[]>> | undefined;

function allReach() {
  if (reach) return reach;
  reach = new Map();
  for (const b of BOOKS)
    for (let ch = 1; ch <= b.chapters; ch++)
      for (const ids of Object.values(chapterNames(b.osis, ch)))
        for (const id of ids) {
          let books = reach.get(id);
          if (!books) reach.set(id, (books = new Map()));
          const chs = books.get(b.osis) ?? [];
          if (chs.at(-1) !== ch) chs.push(ch);
          books.set(b.osis, chs);
        }
  return reach;
}

export type NameWhere = {
  /** The book being read ("Genesis"). */
  book: string;
  /** Its other chapters that name it. */
  here: { n: number; href: string }[];
  /** Other books that name it: each opens at the first chapter that does. */
  books: { name: string; href: string; chapters: number }[];
};

/** Where else an index entry is named, seen from one chapter. */
export function nameWhere(
  id: string,
  osis: string,
  chapter: number,
): NameWhere | undefined {
  const books = allReach().get(id);
  if (!books) return undefined;
  const here = (books.get(osis) ?? [])
    .filter((n) => n !== chapter)
    .map((n) => ({ n, href: bibleHref(osis, n) }));
  const others = BOOKS.filter((b) => b.osis !== osis && books.has(b.osis)).map(
    (b) => {
      const chs = books.get(b.osis)!;
      return {
        name: b.name,
        href: bibleHref(b.osis, chs[0]),
        chapters: chs.length,
      };
    },
  );
  if (!here.length && !others.length) return undefined;
  return {
    book: BOOKS.find((b) => b.osis === osis)!.name,
    here,
    books: others,
  };
}

export type FeatureLink = { href: string; title: string; note: string };

/** Path steps and Atlas journeys that feature one of our people or places. */
export function featuredIn(kind: string, id: string): FeatureLink[] {
  const steps = visiblePaths().flatMap((path) =>
    path.sessions.flatMap((s, i) =>
      (s.spotlight?.kind === kind && s.spotlight.id === id) ||
      (kind === "place" && s.seeIt?.place === id)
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
  const journeys = getContent()
    .journeys.filter(isVisible)
    .filter((j) =>
      kind === "person"
        ? j.people.includes(id)
        : j.stops.some((s) => s.place === id),
    )
    .map((j) => ({
      href: `/atlas?journey=${j.id}`,
      title: j.title,
      note: "A journey on the Atlas",
    }));
  return [...steps, ...journeys];
}

/**
 * The story-ribbon era a chapter belongs to: its arc's era where the book
 * gives one (Genesis moves from Creation to the Patriarchs), else the book's.
 * Only for the books we have written up.
 */
export function chapterEra(osis: string, chapter: number): EraId | undefined {
  const book = getContent().books.find((b) => b.osis === osis);
  if (!book) return undefined;
  const arc = book.arcs.find((a) => touchesChapter(a.range, osis, chapter));
  return (arc?.era ?? book.storyPlace) as EraId;
}
