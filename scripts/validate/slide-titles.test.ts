import { describe, expect, it } from "vitest";
import { deckTitleProblems, slideTitleProblems } from "./slide-titles";

const idea = (id: string, title: string, n: number, heads?: string[]) => ({
  id,
  title,
  body: Array.from({ length: n }, (_, i) => `Paragraph ${i + 1}.`),
  heads,
});

describe("slideTitleProblems", () => {
  it("passes a stop whose cards each have their own heading", () => {
    expect(
      slideTitleProblems([
        idea("a", "Loyalty in a foreign land", 2, ["Wherever you go"]),
        idea("b", "A night at the threshing floor", 1),
      ]),
    ).toEqual([]);
  });

  it("flags an idea of several cards with no heads", () => {
    expect(slideTitleProblems([idea("where-you-go", "Loyalty", 3)])).toEqual([
      'key idea "where-you-go" has 3 cards and no heads, so each card repeats its title',
    ]);
  });

  it("flags a heading repeated within an idea or across ideas", () => {
    expect(
      slideTitleProblems([idea("a", "It is finished", 2, ["It is finished"])]),
    ).toEqual(['two cards are headed "It is finished"']);
    expect(
      slideTitleProblems([idea("a", "The vow", 1), idea("b", "The vow", 1)]),
    ).toEqual(['two cards are headed "The vow"']);
  });

  it("flags the same words in another order, ignoring case and punctuation", () => {
    expect(
      slideTitleProblems([idea("a", "Ruth's choice", 2, ["Choice, Ruth's"])]),
    ).toEqual(['"Choice, Ruth\'s" repeats "Ruth\'s choice" in another order']);
  });
});

describe("deckTitleProblems", () => {
  const deep = (deeperHeads?: string[]) => ({
    ...idea("isaac", "The test on Mount Moriah", 2, ["The promise renewed"]),
    deeper: ["How Jews read it.", "How Christians and Muslims read it."],
    deeperHeads,
  });

  it("passes a deck with a title for each page, or none written yet", () => {
    expect(
      deckTitleProblems(deep(["The Akedah", "Hebrews and the Qur'an"])),
    ).toEqual([]);
    expect(deckTitleProblems(deep())).toEqual([]);
  });

  it("flags a count that doesn't match the deeper paragraphs", () => {
    expect(deckTitleProblems(deep(["The Akedah"]))).toEqual([
      "1 deeperHeads for 2 deeper paragraphs: write one for each",
    ]);
  });

  it("flags a title used twice in the idea, or the stand-in as a title", () => {
    expect(
      deckTitleProblems(deep(["The promise renewed", "More to know"])),
    ).toEqual([
      '"More to know" is what a page with no title says',
      'two cards are headed "The promise renewed"',
    ]);
  });

  it("checks the deeper titles of an idea of one paragraph, which has no heads", () => {
    expect(
      deckTitleProblems({
        ...idea("vow", "The vow", 1),
        deeper: ["One.", "Two."],
        deeperHeads: ["The vow", "Its cost"],
      }),
    ).toEqual(['two cards are headed "The vow"']);
  });
});
