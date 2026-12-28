import { describe, expect, test } from "vitest";
import { passportPages } from "./arcs";
import { fullArcs, openingPage, openingSpread } from "./path-arcs";

// r2-passport-even-arcs: a path with an even count of arcs (Joseph has 2)
// drew its closing pages on the wrong sides. Pages are numbered from the
// cover (0); an even page is a right-hand page, an odd one a left.
const PATHS = [
  "whole-story",
  "joseph",
  "babylon",
  "jesus",
  "paul",
  "the-cross",
  "david",
  "ruth",
  "the-temple",
  "mary",
  "egypt",
  "the-tablets",
  "moses",
  "the-bronze-serpent",
  "christmas",
  "the-exodus",
  "the-ark",
  "the-jordan",
  "elijah",
  "peter",
  "women-of-the-bible",
  "line-of-david",
];

describe("every passport closes the same way", () => {
  test("Joseph's arcs are an even count, so the check covers one", () => {
    expect(fullArcs("joseph")!.length % 2).toBe(0);
  });
  for (const id of PATHS) {
    const arcs = fullArcs(id)!;
    test(`${id}: every leaf has two sides`, () => {
      expect(passportPages(arcs) % 2).toBe(0);
    });
    test(`${id}: the stamp page is the left of the last spread on the home card`, () => {
      // bare: ... last arc, [pad], stamp page (left), leather endpaper (right), back cover
      const done = openingPage(arcs);
      expect(done % 2).toBe(1);
      expect(done).toBe(passportPages(arcs) - 3);
      expect(openingSpread(arcs)).toBe((done + 1) / 2);
    });
  }
});
