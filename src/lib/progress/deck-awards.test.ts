import { describe, expect, it } from "vitest";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import {
  deckAwards,
  deckAwardsEarned,
  deckLevels,
  type DeckLevel,
} from "./deck-awards";
import { deckSets } from "./deck-sets";
import type { AnswerRecord } from "./model";
import type { Catalog } from "./rules";

/** Every book with one deck of two cards, five questions each. */
const catalog: Catalog = {
  books: BOOKS.map((b) => ({
    id: bookSlug(b),
    title: b.name,
    ideas: [],
    questions: [],
    cards: [1, 2].map((n) => ({
      idea: `${bookSlug(b)}-${n}`,
      quiz: `${bookSlug(b)}-${n}`,
      questions: ["a", "b", "c", "d", "e"],
    })),
  })),
};
const holds = (book: string) => [{ idea: `${book}-1` }, { idea: `${book}-2` }];
/** The first `right` of a deck's ten questions answered right, the rest wrong. */
const answers = (book: string, right: number, at = 1): AnswerRecord[] =>
  [1, 2]
    .flatMap((n) => ["a", "b", "c", "d", "e"].map((q) => ({ n, q })))
    .map(({ n, q }, i) => ({
      quiz: `${book}-${n}`,
      q,
      book,
      idea: `${book}-${n}`,
      choice: 0,
      correct: i < right,
      at,
      day: "2026-12-29",
    }));
const ruth = (right: number, held = holds("ruth")) =>
  deckLevels({ answers: answers("ruth", right) }, catalog, held).get("ruth");

describe("a book's deck", () => {
  it.each([
    [0, "stamp"],
    [7, "stamp"],
    [8, "bronze"],
    [9, "silver"],
    [10, "gold"],
  ] as const)("with %i of 10 answers right stands at %s", (right, level) => {
    expect(ruth(right)).toBe(level);
  });

  it("has no level until every card is collected, however many are right", () => {
    expect(ruth(10, [{ idea: "ruth-1" }])).toBeUndefined();
    expect(ruth(10, [])).toBeUndefined();
  });

  it("counts a question by its latest answer, up or down", () => {
    const at = (first: number, then: number) =>
      deckLevels(
        { answers: [...answers("ruth", then, 2), ...answers("ruth", first)] },
        catalog,
        holds("ruth"),
      ).get("ruth");
    expect(at(0, 10)).toBe("gold");
    expect(at(10, 8)).toBe("bronze");
  });

  it("counts an unanswered question as not right", () => {
    const levels = deckLevels({ answers: [] }, catalog, holds("ruth"));
    expect(levels.get("ruth")).toBe("stamp");
  });

  it("leaves out a card with no questions, which can't be collected", () => {
    const withEmpty: Catalog = {
      books: [
        {
          ...catalog.books[0],
          cards: [
            ...catalog.books[0].cards!,
            { idea: "empty", quiz: "empty", questions: [] },
          ],
        },
        { ...catalog.books[1], cards: [] },
      ],
    };
    const levels = deckLevels({ answers: [] }, withEmpty, holds("genesis"));
    expect([...levels]).toEqual([["genesis", "stamp"]]);
  });
});

describe("a testament's decks and all 66", () => {
  const slugs = (t?: "OT" | "NT") =>
    BOOKS.filter((b) => !t || b.testament === t).map(bookSlug);
  const awards = (levels: Record<string, DeckLevel>) =>
    deckAwards(
      deckSets(catalog, Object.keys(levels).flatMap(holds)),
      new Map(Object.entries(levels)),
    );
  const all = (books: string[], level: DeckLevel) =>
    Object.fromEntries(books.map((b) => [b, level]));
  const levelsOf = (levels: Record<string, DeckLevel>) =>
    awards(levels).map((a) => a.level);

  it("come New Testament, Old Testament, then the whole Bible", () => {
    expect(awards({}).map((a) => [a.name, a.decks, a.cards])).toEqual([
      ["New Testament", 27, 54],
      ["Old Testament", 39, 78],
      ["The whole Bible", 66, 132],
    ]);
  });

  it("each fan five different decks, though a testament has only three sets", () => {
    for (const a of awards({})) expect(new Set(a.fan).size).toBe(5);
  });

  it("stand nowhere until every deck is complete", () => {
    expect(levelsOf({})).toEqual([null, null, null]);
    const allButJude = all(
      slugs("NT").filter((b) => b !== "jude"),
      "gold",
    );
    const [nt] = awards(allButJude);
    expect(nt.level).toBeNull();
    expect(nt.next).toEqual({ level: "stamp", there: 26 });
  });

  it("stand at the lowest level among their decks", () => {
    const nt = all(slugs("NT"), "gold");
    expect(levelsOf(nt)).toEqual(["gold", null, null]);
    expect(levelsOf({ ...nt, jude: "bronze" })[0]).toBe("bronze");
    expect(awards({ ...nt, jude: "stamp" })[0]).toMatchObject({
      level: "stamp",
      next: { level: "bronze", there: 26 },
    });
  });

  it("puts all 66 at the lower of the two testaments", () => {
    expect(
      levelsOf({ ...all(slugs("NT"), "gold"), ...all(slugs("OT"), "silver") }),
    ).toEqual(["gold", "silver", "silver"]);
  });

  it("counts every level reached", () => {
    expect(deckAwardsEarned(awards({}))).toBe(0);
    expect(deckAwardsEarned(awards(all(slugs("NT"), "bronze")))).toBe(2);
    const gold = awards(all(slugs(), "gold"));
    expect(deckAwardsEarned(gold)).toBe(12);
    expect(gold.every((a) => a.next === null)).toBe(true);
  });
});
