import { describe, expect, it } from "vitest";
import { EMPTY_PROGRESS, type ProgressState } from "./model";
import { cardsReadyAfter, readyCards, type PassageCard } from "./passage-cards";

const at = Date.UTC(2026, 11, 7);
const chapter = (book: string, n: number, read = true, t = at) => ({
  book,
  chapter: n,
  read,
  at: t,
  day: "2026-12-07",
});
const state = (chapters: ProgressState["chapters"]): ProgressState => ({
  ...EMPTY_PROGRESS,
  chapters,
});
const cards: PassageCard[] = [
  { idea: "jubilee", title: "Jubilee", chapters: [25] },
  { idea: "be-holy", title: "Be holy", chapters: [11, 19, 20] },
];
const none = new Set<string>();

describe("readyCards", () => {
  it("is ready only when every chapter is finished", () => {
    const s = state([chapter("leviticus", 11), chapter("leviticus", 19)]);
    expect(readyCards(s, "leviticus", cards, none)).toEqual([]);
    const all = state([...s.chapters, chapter("leviticus", 20)]);
    expect(
      readyCards(all, "leviticus", cards, none).map((c) => c.idea),
    ).toEqual(["be-holy"]);
  });

  it("leaves out collected cards and other books' chapters", () => {
    const s = state([chapter("leviticus", 25), chapter("numbers", 11)]);
    expect(readyCards(s, "leviticus", cards, new Set(["jubilee"]))).toEqual([]);
    expect(readyCards(s, "numbers", cards, none)).toEqual([]);
  });

  it("follows the latest mark when a chapter is unmarked", () => {
    const s = state([
      chapter("leviticus", 25),
      chapter("leviticus", 25, false, at + 1),
    ]);
    expect(readyCards(s, "leviticus", cards, none)).toEqual([]);
  });
});

describe("cardsReadyAfter", () => {
  it("offers a card on whichever of its chapters is finished last", () => {
    const s = state([
      chapter("leviticus", 20),
      chapter("leviticus", 11),
      chapter("leviticus", 19),
    ]);
    expect(
      cardsReadyAfter(s, "leviticus", 11, cards, none).map((c) => c.idea),
    ).toEqual(["be-holy"]);
    expect(cardsReadyAfter(s, "leviticus", 12, cards, none)).toEqual([]);
  });
});
