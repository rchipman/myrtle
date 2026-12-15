import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { displayFace } from "@/lib/card-faces";
import { cardBack } from "@/lib/content/card-back";
import { cardFaces } from "@/lib/content/site-content";
import { shelfGroups } from "@/lib/content/shelf";
import { visiblePaths } from "@/lib/content/paths";
import { RethinkMock } from "./rethink-mock";

export const metadata: Metadata = {
  title: "My Journey rethink · Design system",
  robots: { index: false },
};

const BOOKS = ["genesis", "exodus", "ruth"];

/**
 * Mock (Rob, 2026-12-12: "we cut the road page but keep the level system,
 * maybe let the user pick their portrait", and the hub's row as "cards,
 * chapters (books if they complete an entire book), and passports"; "we need
 * to rethink awards"). Dev only; nothing here is wired in.
 */
export default function Page() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const all = cardFaces();
  const groups = shelfGroups();
  const paths = visiblePaths();
  const totals = {
    cards: all.length,
    decks: new Set(all.map((f) => f.book)).size,
    books: groups.reduce((n, g) => n + g.books.length, 0),
    chapters: groups.reduce(
      (n, g) => n + g.books.reduce((m, b) => m + b.chapters, 0),
      0,
    ),
    passports: paths.length,
    stamps: paths.reduce((n, x) => n + x.sessions.length, 0),
  };
  /** The longest names, to test the in-progress lines (Rob: "use the longest books and path names"). */
  const books = groups.flatMap((g) => g.books);
  const book = books.reduce((a, b) => (b.name.length > a.name.length ? b : a));
  const path = paths.reduce((a, b) =>
    b.title.length > a.title.length ? b : a,
  );
  const deckSizes = new Map<string, number>();
  for (const f of all) deckSizes.set(f.book, (deckSizes.get(f.book) ?? 0) + 1);
  const deckName = (id: string) => books.find((b) => b.id === id)?.name ?? id;
  const deck = [...deckSizes.keys()]
    .filter((id) => books.some((b) => b.id === id))
    .reduce((a, b) => (deckName(b).length > deckName(a).length ? b : a));
  /** For the row's popovers: each book and path on it, with what to pick up next. */
  const popBook = (b: (typeof books)[number]) => ({
    osis: b.osis,
    id: b.id,
    name: b.name,
    chapters: b.chapters,
    ideas: b.ideas,
  });
  const popBooks = Object.fromEntries(
    books
      .filter(
        (b) =>
          groups[0].books.slice(0, 5).includes(b) || BOOKS.includes(b.id ?? ""),
      )
      .flatMap((b) => [
        [b.osis, popBook(b)],
        ...(b.id ? [[b.id, popBook(b)]] : []),
      ]),
  );
  const popPaths = Object.fromEntries(
    paths
      .filter((x) => ["christmas", "the-exodus", "whole-story"].includes(x.id))
      .map((x) => [
        x.id,
        {
          id: x.id,
          title: x.title,
          stops: x.sessions.map((s) => ({ id: s.id, title: s.title })),
        },
      ]),
  );
  const longest = {
    book: book.name,
    chapters: book.chapters,
    deck: deckName(deck),
    cards: deckSizes.get(deck) ?? 0,
    path: path.title,
    stamps: path.sessions.length,
  };
  const faces = all
    .map(displayFace)
    .filter((f) => f.book === "genesis")
    .slice(0, 3);
  return (
    <main className="mx-auto max-w-5xl px-5 pb-24 sm:px-8">
      <RethinkMock
        faces={faces}
        deck={all.map(displayFace).filter((f) => f.book === "genesis")}
        backs={BOOKS.map((id) => cardBack(id))}
        totals={totals}
        longest={longest}
        popBooks={popBooks}
        popPaths={popPaths}
        spines={groups[0].books.slice(0, 5).map((b) => ({
          osis: b.osis,
          name: b.name,
          height: b.size.height,
          width: b.size.width,
          era: b.id ? cardBack(b.id).era : undefined,
          genre: groups[0].genre,
        }))}
        allBooks={groups.flatMap((g) =>
          g.books.map((b) => ({
            osis: b.osis,
            name: b.name,
            height: b.size.height,
            width: b.size.width,
            era: b.id ? cardBack(b.id).era : undefined,
            genre: g.genre,
          })),
        )}
      />
    </main>
  );
}
