/**
 * Every list of the 66 books goes by the nine sections
 * (nine-sections-everywhere; Rob, 2026-12-28: "yes makes sense").
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BookList } from "@/components/bible/chapter-jump";
import { DeckShelf } from "@/components/progress/deck-shelf";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { SECTIONS } from "@/lib/bible/sections";
import type { CardFaceDisplay } from "@/lib/card-faces";

vi.mock("server-only", () => ({}));
const { rolodexBooks } = await import("./rolodex");
const { shelfGroups } = await import("./shelf");

const NINE = SECTIONS.map((s) => [s.name, s.books.map((b) => b.name)]);

describe("lists of books", () => {
  it("the Read shelf stands under the nine", () => {
    expect(
      shelfGroups().map((g) => [g.label, g.books.map((b) => b.name)]),
    ).toEqual(NINE);
  });

  it("the book picker lists under the nine", () => {
    const groups = Map.groupBy(rolodexBooks(), (b) => b.group);
    expect(
      [...groups].map(([name, list]) => [name, list.map((b) => b.label)]),
    ).toEqual(NINE);
  });

  it("the Chapters sheet's list of books, opened, stands under the nine, in two testaments", () => {
    const html = renderToStaticMarkup(
      <BookList here="Ruth" shown="Ruth" onPick={() => {}} />,
    );
    const text = (s?: string) => s?.replace(/<[^>]+>/g, "");
    // the testaments are h3, the sections under each h4
    expect(
      html
        .split("<h3")
        .slice(1)
        .map((t) => [
          text(`<h3${t}`.match(/<h3.*?<\/h3>/)?.[0]),
          [...t.matchAll(/<h4.*?<\/h4>/g)].map((m) => text(m[0])),
        ]),
    ).toEqual(
      [
        ["Old Testament", "OT"],
        ["New Testament", "NT"],
      ].map(([label, id]) => [
        label,
        SECTIONS.filter((s) => s.testament === id).map((s) => s.name),
      ]),
    );
    expect(
      html
        .split("<h4")
        .slice(1)
        .map((s) => `<h4${s}`)
        .map((s) => [
          text(s.match(/<h4.*?<\/h4>/)?.[0]),
          [...s.matchAll(/<button.*?<\/button>/g)].map((m) => text(m[0])),
        ]),
    ).toEqual(NINE);
    // this book, and no other, is marked
    expect(
      [...html.matchAll(/<button[^>]*aria-current="true"[^>]*>([^<]+)/g)].map(
        (m) => m[1],
      ),
    ).toEqual(["Ruth"]);
  });

  it("the decks shelve under the nine, Beyond the Bible last", () => {
    // Beyond first, so its place comes from the shelf and not the list
    const faces = [
      { idea: "x", book: "early-church", bookTitle: "The early church" },
      ...BOOKS.map((b) => ({
        idea: `${bookSlug(b)}-1`,
        book: bookSlug(b),
        bookTitle: b.name,
      })),
    ] as CardFaceDisplay[];
    const html = renderToStaticMarkup(
      <DeckShelf
        faces={faces}
        backs={{}}
        standing={new Map()}
        levels={new Map()}
      />,
    );
    const shelves = html.split("<section").slice(1);
    const text = (s?: string) => s?.replace(/<[^>]+>/g, "");
    expect(
      shelves.map((s) => [
        text(s.match(/<h3.*?<\/h3>/)?.[0]),
        [...s.matchAll(/max-width:150px">([^<]+)</g)].map((m) => m[1]),
      ]),
    ).toEqual([...NINE, ["Beyond the Bible", ["The early church"]]]);
  });

  it("no list keeps its own grouping", () => {
    const src = join(process.cwd(), "src");
    const uses = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
      .filter((f) => /\bGENRE_LABEL\b/.test(readFileSync(join(src, f), "utf8")))
      .sort();
    // the genre's words are for what a book's own page says of it (openBook),
    // and for naming each cover's framing on the design page
    expect(uses).toEqual([
      "app/tfl/design-system/page.dev.tsx",
      "lib/content/read.ts",
      "lib/content/shelf.ts",
    ]);
    for (const f of [
      "app/(site)/journey/journey-view.tsx",
      "components/bible/chapter-jump.tsx",
      "components/bible/swap-book.tsx",
      "components/progress/deck-shelf.tsx",
      "lib/content/rolodex.ts",
      "lib/content/shelf.ts",
    ])
      expect(readFileSync(join(src, f), "utf8"), f).toMatch(
        /\b(bySection|byTestament)\(/,
      );
    // and no list of books splits them by testament (but the /bible page, for now)
    const split = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx$/.test(f) && !/\.test\.tsx$/.test(f))
      .filter((f) => !f.startsWith("app/tfl/"))
      .filter((f) =>
        /BOOKS\.filter\(\(b\) => b\.testament ===/.test(
          readFileSync(join(src, f), "utf8"),
        ),
      );
    expect(split).toEqual(["app/(site)/bible/page.tsx"]);
  });
});
