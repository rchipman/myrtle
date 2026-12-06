import { describe, expect, it } from "vitest";
import {
  canonGenre,
  spineSize,
  arcsWithIdeas,
  claimSourceIds,
  groupByGenre,
  ideasInReadingOrder,
  neighbours,
  teaser,
} from "./read";
import type { Claim } from "./schema";

describe("groupByGenre", () => {
  it("orders genres as the spec does and books canonically, dropping empty genres", () => {
    const groups = groupByGenre([
      { osis: "Rom", genre: "letters" as const },
      { osis: "Ruth", genre: "history" as const },
      { osis: "Gen", genre: "law" as const },
      { osis: "Josh", genre: "history" as const },
    ]);
    expect(groups.map((g) => g.label)).toEqual(["Law", "History", "Letters"]);
    expect(groups[1].books.map((b) => b.osis)).toEqual(["Josh", "Ruth"]);
  });
});

describe("reading order", () => {
  const book = { arcs: [{ id: "a" }, { id: "b" }] } as never;
  const ideas = [
    { id: "b2", arc: "b", order: 2 },
    { id: "a2", arc: "a", order: 2 },
    { id: "b1", arc: "b", order: 1 },
    { id: "a1", arc: "a", order: 1 },
    { id: "lost", arc: "zzz", order: 0 },
  ];

  it("sorts by arc position, then order, with unknown arcs last", () => {
    expect(ideasInReadingOrder(book, ideas).map((i) => i.id)).toEqual([
      "a1",
      "a2",
      "b1",
      "b2",
      "lost",
    ]);
  });

  it("groups ideas under their arcs and keeps empty arcs", () => {
    const arcs = arcsWithIdeas(book, ideas.slice(0, 2));
    expect(arcs.map((a) => a.ideas.map((i) => i.id))).toEqual([["a2"], ["b2"]]);
    expect(arcsWithIdeas(book, [])[0].ideas).toEqual([]);
  });

  it("finds neighbours, with none at the ends", () => {
    const list = [{ id: "x" }, { id: "y" }, { id: "z" }];
    expect(neighbours(list, "y")).toEqual({ prev: list[0], next: list[2] });
    expect(neighbours(list, "x").prev).toBeUndefined();
    expect(neighbours(list, "z").next).toBeUndefined();
    expect(neighbours(list, "nope")).toEqual({
      prev: undefined,
      next: undefined,
    });
  });
});

describe("teaser", () => {
  it("returns the first sentence", () => {
    expect(teaser("First one. Second one.")).toBe("First one.");
    expect(teaser("A **bold** start. Then more.")).toBe("A bold start.");
  });
  it("does not split on a dot inside a number", () => {
    expect(teaser("Version 1.5 is out. Next.")).toBe("Version 1.5 is out.");
  });
  it("clips a very long sentence at a word", () => {
    const t = teaser("word ".repeat(100), 40);
    expect(t.length).toBeLessThanOrEqual(41);
    expect(t.endsWith("…")).toBe(true);
  });
});

describe("claimSourceIds", () => {
  it("collects claim and position sources once each", () => {
    const claims = [
      {
        text: "x",
        certainty: "debated",
        refs: [],
        sources: ["a", "b"],
        positions: [
          { label: "p", text: "t", sources: ["b", "c"] },
          { label: "q", text: "t", sources: [] },
        ],
      },
    ] as Claim[];
    expect(claimSourceIds(claims)).toEqual(["a", "b", "c"]);
  });
});

describe("the shelf", () => {
  it("puts every book in its genre", () => {
    expect(canonGenre("Gen")).toBe("law");
    expect(canonGenre("Deut")).toBe("law");
    expect(canonGenre("Josh")).toBe("history");
    expect(canonGenre("Esth")).toBe("history");
    expect(canonGenre("Job")).toBe("wisdom");
    expect(canonGenre("Song")).toBe("wisdom");
    expect(canonGenre("Lam")).toBe("prophets");
    expect(canonGenre("Mal")).toBe("prophets");
    expect(canonGenre("Acts")).toBe("gospels-acts");
    expect(canonGenre("Rom")).toBe("letters");
    expect(canonGenre("Jude")).toBe("letters");
    expect(canonGenre("Rev")).toBe("apocalypse");
  });

  it("sizes spines by length, within bounds", () => {
    const jude = spineSize(1);
    const mark = spineSize(16);
    const psalms = spineSize(150);
    expect(jude.height).toBeLessThan(mark.height);
    expect(mark.height).toBeLessThan(psalms.height);
    expect(psalms).toEqual({ height: 15, width: 3.75 });
    expect(spineSize(500)).toEqual(psalms);
  });
});
