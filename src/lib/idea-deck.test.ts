import { describe, expect, it } from "vitest";
import { deckPlaces, readingTitles, unreadPages } from "./idea-deck";
import { slideReadKey } from "./progress/slide-reads";

const all = { reading: 3, verses: true, chapter: true, sources: true };
const read = (...marks: string[]) =>
  Object.fromEntries(marks.map((m) => [m, 1]));
/** A mark as the deck left it before its verses had a page of their own. */
const old = (n: number) => slideReadKey("isaac", "page", n);

describe("a key idea's deck", () => {
  it("tells the idea, then its verses, the chapter and the sources", () => {
    expect(deckPlaces("isaac", all).map((p) => p.id)).toEqual([
      "page-1",
      "page-2",
      "page-3",
      "verses",
      "chapter",
      "sources",
    ]);
  });

  it("leaves out a page with nothing on it", () => {
    const places = deckPlaces("isaac", {
      reading: 1,
      verses: true,
      chapter: false,
      sources: false,
    });
    expect(places.map((p) => p.id)).toEqual(["page-1", "verses"]);
  });

  it("gives every page a mark of its own", () => {
    const marks = deckPlaces("isaac", all).map((p) => p.mark);
    expect(new Set(marks).size).toBe(marks.length);
  });

  it("keeps the marks a half-read deck already had", () => {
    const pages = deckPlaces("isaac", all);
    expect(unreadPages(pages, read(old(0), old(1)))).toEqual([3, 4, 5, 6]);
  });

  it("asks only for the two new pages of a deck read before them", () => {
    const pages = deckPlaces("isaac", all);
    // its three pages and its sources, which were the fourth
    const seen = read(old(0), old(1), old(2), old(3));
    expect(unreadPages(pages, seen)).toEqual([4, 5]);
  });
});

describe("the titles of its pages", () => {
  const idea = {
    title: "Jacob's dream",
    body: ["a", "b"],
    heads: ["I am with you"],
    deeper: ["c", "d"],
  };

  it("heads the first page with the idea's title, then each with its own", () => {
    expect(
      readingTitles({ ...idea, deeperHeads: ["Once Luz", "A vow"] }),
    ).toEqual(["Jacob’s dream", "I am with you", "Once Luz", "A vow"]);
  });

  it("says More to know on every page whose title isn't written", () => {
    expect(readingTitles(idea).slice(2)).toEqual([
      "More to know",
      "More to know",
    ]);
  });
});
