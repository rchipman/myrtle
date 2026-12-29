import { describe, expect, it } from "vitest";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { SECTIONS } from "@/lib/bible/sections";
import { FAN, deckSets, deckSetsEarned, fanDecks } from "./deck-sets";

const card = (idea: string, questions = ["q1"]) => ({
  idea,
  quiz: `${idea}-quiz`,
  questions,
});
/** Every book of the Bible with a deck of two cards. */
const books = BOOKS.map((b) => {
  const id = bookSlug(b);
  return {
    id,
    title: b.name,
    ideas: [],
    questions: [],
    cards: [card(`${id}-1`), card(`${id}-2`)],
  };
});
const catalog = { books };
const holding = (...ids: string[]) =>
  ids.flatMap((id) => [{ idea: `${id}-1` }, { idea: `${id}-2` }]);
const slugs = (section: string) =>
  SECTIONS.find((s) => s.name === section)!.books.map(bookSlug);
const set = (name: string, ...args: Parameters<typeof deckSets>) =>
  deckSets(...args).find((s) => s.name === name)!;

describe("deck sets", () => {
  it("are the nine sections, with every book's deck in one of them", () => {
    const sets = deckSets(catalog, []);
    expect(sets.map((s) => s.name)).toEqual(SECTIONS.map((s) => s.name));
    expect(sets.flatMap((s) => s.decks.map((d) => d.book)).sort()).toEqual(
      books.map((b) => b.id).sort(),
    );
    expect(sets.reduce((n, s) => n + s.cards, 0)).toBe(66 * 2);
    expect(deckSetsEarned(sets)).toBe(0);
  });

  it("complete a set only on its last card", () => {
    const all = holding(...slugs("Law"));
    const short = set("Law", catalog, all.slice(0, -1));
    expect(short).toMatchObject({ complete: 4, earned: false });
    expect(set("Law", catalog, all)).toMatchObject({
      complete: 5,
      earned: true,
    });
    expect(deckSetsEarned(deckSets(catalog, all))).toBe(1);
  });

  it("don't complete a set while one of its books has no deck", () => {
    const without = {
      books: books.map((b) =>
        b.id === "leviticus" ? { ...b, cards: undefined } : b,
      ),
    };
    expect(set("Law", without, holding(...slugs("Law")))).toMatchObject({
      complete: 4,
      earned: false,
    });
    expect(deckSetsEarned(deckSets({ books: [] }, []))).toBe(0);
  });

  it("leave out a card that can't be collected", () => {
    const extra = {
      books: books.map((b) =>
        b.id === "genesis"
          ? { ...b, cards: [...b.cards, card("genesis-3", [])] }
          : b,
      ),
    };
    expect(set("Law", extra, holding(...slugs("Law")))).toMatchObject({
      cards: 10,
      earned: true,
    });
  });
});

describe("a set's fan", () => {
  const fan = (name: string, ...held: string[]) =>
    fanDecks(set(name, catalog, holding(...held)));

  it("has the section's first book in front and complete decks next", () => {
    const got = fan("Minor Prophets", "malachi");
    expect(got).toHaveLength(FAN);
    expect(got.slice(0, 2)).toMatchObject([
      { book: "hosea", complete: false },
      { book: "malachi", complete: true },
    ]);
  });

  it("has Psalms in front for Wisdom", () => {
    expect(fan("Wisdom")[0].book).toBe("psalms");
  });

  it("never looks complete until the set is", () => {
    const all = slugs("Minor Prophets");
    const short = fan("Minor Prophets", ...all.slice(0, -1));
    expect(short).toHaveLength(FAN);
    expect(short.at(-1)).toMatchObject({ book: "malachi", complete: false });
    expect(fan("Minor Prophets", ...all).every((d) => d.complete)).toBe(true);
  });
});
