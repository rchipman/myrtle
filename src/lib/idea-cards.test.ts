import { describe, expect, it } from "vitest";
import { cardTiles, fallbackPortrait } from "./card-art";
import type { CardArtManifest } from "./content/schema";
import {
  assignCardImages,
  joinQuotes,
  buildCards,
  quoteSlot,
  type CardImage,
  type CardSpec,
} from "./idea-cards";

const idea = (body: number, quotes: number) => ({
  body: Array.from({ length: body }, (_, i) => `p${i}`),
  quotes: Array.from({ length: quotes }, (_, i) => `q${i}`),
});
const short = (cards: CardSpec[]) =>
  cards.map((c) =>
    c.kind === "further" ? "F" : `${c.kind === "body" ? "b" : "q"}${c.index}`,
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
  src: "/art/portraits/ruth-medallion.webp",
  alt: "Painted portrait of Ruth",
  kind: "portrait",
  painted: "/art/portraits/ruth-painted.webp",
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
      "ruth-medallion.webp",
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
      "ruth-medallion.webp",
      null,
    ]);
  });

  it("falls back to the portrait, or to no image at all", () => {
    expect(srcs(assignCardImages(cards, { tiles: [], portrait }))).toEqual([
      "ruth-medallion.webp",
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
      "ruth-medallion.webp",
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
    ).toBe("/art/portraits/jerusalem-medallion.webp");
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
