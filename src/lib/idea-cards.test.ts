import { describe, expect, it } from "vitest";
import { cardTiles, fallbackPortrait } from "./card-art";
import type { CardArtManifest } from "./content/schema";
import {
  assignCardImages,
  joinQuotes,
  buildCards,
  quoteSlot,
  readAlongCards,
  type CardImage,
  type CardSpec,
} from "./idea-cards";

const idea = (body: number, quotes: number) => ({
  body: Array.from({ length: body }, (_, i) => `p${i}`),
  quotes: Array.from({ length: quotes }, (_, i) => `q${i}`),
});
const short = (cards: CardSpec[]) =>
  cards.map((c) =>
    c.kind === "further"
      ? "F"
      : c.kind === "verse"
        ? `v:${c.ref}`
        : `${c.kind === "body" ? (c.bare ? "B" : "b") : "q"}${c.index}`,
  );

describe("buildCards", () => {
  it("makes one card per paragraph and quote, then Go further", () => {
    expect(short(buildCards(idea(3, 1)))).toEqual([
      "b0",
      "b1",
      "q0",
      "b2",
      "F",
    ]);
  });

  it("places quote i after body card i + 1, capped at the last paragraph", () => {
    expect(short(buildCards(idea(4, 2)))).toEqual([
      "b0",
      "b1",
      "q0",
      "b2",
      "q1",
      "b3",
      "F",
    ]);
    expect(short(buildCards(idea(3, 3)))).toEqual([
      "b0",
      "b1",
      "q0",
      "b2",
      "q1",
      "q2",
      "F",
    ]);
    expect(short(buildCards(idea(1, 2)))).toEqual(["b0", "q0", "q1", "F"]);
    expect(short(buildCards(idea(2, 1)))).toEqual(["b0", "b1", "q0", "F"]);
    expect(quoteSlot(0, 5)).toBe(1);
    expect(quoteSlot(7, 5)).toBe(4);
  });

  it("keeps every paragraph and quote exactly once, in order", () => {
    for (let b = 1; b <= 5; b++)
      for (let q = 1; q <= 3; q++) {
        const cards = buildCards(idea(b, q));
        const bodies = cards.filter((c) => c.kind === "body");
        const quotes = cards.filter((c) => c.kind === "quote");
        expect(bodies.map((c) => c.index)).toEqual([...Array(b).keys()]);
        expect(quotes.map((c) => c.index)).toEqual([...Array(q).keys()]);
        expect(cards[0]).toEqual({ kind: "body", index: 0 });
        expect(cards.at(-1)).toEqual({ kind: "further" });
      }
  });

  it("can leave out Go further", () => {
    expect(short(buildCards(idea(2, 1), { further: false }))).toEqual([
      "b0",
      "b1",
      "q0",
    ]);
  });
});

const tile = (n: number): CardImage => ({
  src: `/art/cards/ruth/where-you-go-${n}.webp`,
  alt: `Tile ${n}`,
  kind: "tile",
});
const portrait: CardImage = {
  src: "/art/portraits/sketch-ruth-medallion.webp",
  alt: "Sketch of Ruth",
  kind: "portrait",
};
const srcs = (images: Array<CardImage | undefined>) =>
  images.map((i) => i?.src.split("/").pop() ?? null);

describe("assignCardImages", () => {
  const cards = buildCards(idea(3, 2)); // b0 b1 q0 b2 q1 F

  it("gives card n tile n, then the portrait once, then nothing", () => {
    expect(
      srcs(assignCardImages(cards, { tiles: [tile(1), tile(2)], portrait })),
    ).toEqual([
      "where-you-go-1.webp",
      "where-you-go-2.webp",
      "sketch-ruth-medallion.webp",
      null,
      null,
      null,
    ]);
  });

  it("uses all four tiles before the portrait, and never on Go further", () => {
    const images = assignCardImages(cards, {
      tiles: [tile(1), tile(2), tile(3), tile(4)],
      portrait,
    });
    expect(srcs(images)).toEqual([
      "where-you-go-1.webp",
      "where-you-go-2.webp",
      "where-you-go-3.webp",
      "where-you-go-4.webp",
      "sketch-ruth-medallion.webp",
      null,
    ]);
  });

  it("falls back to the portrait, or to no image at all", () => {
    expect(srcs(assignCardImages(cards, { tiles: [], portrait }))).toEqual([
      "sketch-ruth-medallion.webp",
      null,
      null,
      null,
      null,
      null,
    ]);
    expect(assignCardImages(cards, { tiles: [] })).toEqual(
      Array(6).fill(undefined),
    );
  });

  it("never shows the same image twice", () => {
    // A tile that is the portrait itself, and a tile listed twice.
    const same = { ...portrait, kind: "tile" as const };
    const images = assignCardImages(cards, {
      tiles: [same, tile(2), tile(2)],
      portrait,
    });
    expect(srcs(images)).toEqual([
      "sketch-ruth-medallion.webp",
      "where-you-go-2.webp",
      null,
      null,
      null,
      null,
    ]);
    const shown = images.flatMap((i) => (i ? [i.src] : []));
    expect(new Set(shown).size).toBe(shown.length);
  });
});

describe("card art", () => {
  // A fixture manifest with placeholder tiles for one Ruth idea (tests only).
  const fixture: CardArtManifest["ideas"] = {
    "ruth/where-you-go": [
      {
        src: "/art/cards/ruth/where-you-go-1.webp",
        alt: "Ruth and Naomi on the road from Moab.",
        status: "approved",
        prompt:
          "2×2 sheet: medallion paintings for 'Loyalty in a foreign land'.",
        model: "gemini-3-pro-image",
      },
      {
        src: "/art/cards/ruth/where-you-go-2.webp",
        alt: "Orpah turning back toward Moab.",
        status: "draft",
        prompt:
          "2×2 sheet: medallion paintings for 'Loyalty in a foreign land'.",
        model: "gemini-3-pro-image",
      },
    ],
  };

  it("reads an idea's tiles in order (drafts in development)", () => {
    expect(srcs(cardTiles("ruth", "where-you-go", fixture))).toEqual([
      "where-you-go-1.webp",
      "where-you-go-2.webp",
    ]);
    expect(cardTiles("ruth", "hesed", fixture)).toEqual([]);
  });

  it("picks the first tagged person or place with a portrait", () => {
    expect(
      fallbackPortrait([
        { kind: "theme", name: "Loyalty", portrait: "ruth" },
        { kind: "person", name: "Naomi" },
        { kind: "person", name: "Ruth", portrait: "ruth" },
        { kind: "place", name: "Jerusalem", portrait: "jerusalem" },
      ]),
    ).toEqual(portrait);
    expect(
      fallbackPortrait([
        { kind: "person", name: "Nobody", portrait: "not-drawn" },
        { kind: "place", name: "Jerusalem", portrait: "jerusalem" },
      ])?.src,
    ).toBe("/art/portraits/sketch-jerusalem-medallion.webp");
    expect(fallbackPortrait([{ kind: "person", name: "Naomi" }])).toBe(
      undefined,
    );
  });
});

describe("joinQuotes", () => {
  it("joins quote cards in a row, Bible quotes only", () => {
    const cards = joinQuotes(
      [
        { kind: "body", index: 0 },
        { kind: "quote", index: 0 },
        { kind: "body", index: 1 },
        { kind: "quote", index: 1 },
        { kind: "quote", index: 2 },
        { kind: "quote", index: 3 },
      ],
      (q) => q !== 3,
    );
    expect(cards).toEqual([
      { kind: "body", index: 0 },
      { kind: "quote", index: 0 },
      { kind: "body", index: 1 },
      { kind: "quote", index: 1, also: [2] },
      { kind: "quote", index: 3 },
    ]);
  });
});

describe("readAlongCards (path-slides-follow-narration)", () => {
  const body = ["p0", "p1", "p2"];
  it("lays the paragraphs out first, then a card per reading as read", () => {
    const cards = readAlongCards(
      { body, quotes: [], verses: ["Gen 1:31", "Gen 1:27", "Gen 1:1"] },
      ["Gen 1:1-3", "Gen 1:26-27", "Gen 1:31"],
    );
    // every paragraph's verse is read on a reading's card, so none repeats
    expect(short(cards)).toEqual([
      "B0",
      "B1",
      "B2",
      "v:Gen 1:1-3",
      "v:Gen 1:26-27",
      "v:Gen 1:31",
      "F",
    ]);
  });

  it("shows no paragraph's verse, even one no reading reads (path-idea-card-verses)", () => {
    const cards = readAlongCards(
      {
        body,
        quotes: [],
        verses: ["Josh 6:1-20", "Josh 6:20-21", "Josh 6:26-27"],
      },
      ["Josh 6:2", "Josh 6:16"],
      { further: false },
    );
    expect(short(cards)).toEqual([
      "B0",
      "B1",
      "B2",
      "v:Josh 6:2",
      "v:Josh 6:16",
    ]);
  });

  it("leaves quotes no reading reads, and another writer's words, after the readings", () => {
    const cards = readAlongCards(
      { body, quotes: ["John 1:1", null, "John 1:5", "John 1:9"] },
      ["John 1:5", "John 1:1"],
      { further: false },
    );
    expect(short(cards)).toEqual([
      "b0",
      "b1",
      "b2",
      "v:John 1:5",
      "v:John 1:1",
      "q1",
      "q3",
    ]);
  });
});
