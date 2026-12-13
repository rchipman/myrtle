import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { chapterXrefs, opening } = await import("./xrefs");

describe("chapter cross-references", () => {
  it("lists the strongest links out of a chapter, in verse order", () => {
    const refs = chapterXrefs("Gen", 1);
    expect(refs.length).toBeGreaterThan(3);
    expect(refs.length).toBeLessThanOrEqual(10);
    const froms = refs.map((r) => r.from);
    expect(froms).toEqual([...froms].sort((a, b) => a - b));
    // Genesis 1:1 and John 1:1 are the classic pair.
    expect(refs.some((r) => r.label.startsWith("John 1:1"))).toBe(true);
    expect(new Set(froms).size).toBeGreaterThan(3);
    for (const r of refs) {
      expect(r.href).toMatch(/^\/bible\/[a-z0-9]+\/\d+#bsb-v\d+$/);
      expect(r.href.startsWith("/bible/gen/1#")).toBe(false);
      expect(r.text.length).toBeGreaterThan(0);
    }
    expect(new Set(refs.map((r) => r.label)).size).toBe(refs.length);
    // No one verse takes more than two of the links.
    for (const v of new Set(froms))
      expect(froms.filter((f) => f === v).length).toBeLessThanOrEqual(2);
  });

  it("reads ranges that cross chapters and books' short names", () => {
    const refs = chapterXrefs("Rom", 8, 30);
    expect(refs.length).toBeGreaterThan(5);
    expect(refs.every((r) => !r.label.includes("."))).toBe(true);
  });

  it("is empty for a chapter with no links", () => {
    expect(chapterXrefs("Gen", 999)).toEqual([]);
  });

  it("cuts a long verse at a word", () => {
    const t = opening(
      "In the beginning God created the heavens and the earth.",
      30,
    );
    expect(t).toBe("In the beginning God created…");
  });
});

describe("a pair's echoes", () => {
  it("lists each verse of one book that links into another, in order", async () => {
    const { pairEchoes } = await import("./xrefs");
    const rows = pairEchoes("Gen", "Rom");
    expect(rows.length).toBeGreaterThan(5);
    const keys = rows.map((r) => r.from.chapter * 1000 + r.from.verse);
    expect(keys).toEqual([...keys].sort((a, b) => a - b));
    for (const r of rows) {
      expect(r.from.label.startsWith("Genesis ")).toBe(true);
      expect(r.from.text.length).toBeGreaterThan(0);
      const votes = r.links.map((l) => l.votes);
      expect(votes).toEqual([...votes].sort((a, b) => b - a));
      for (const l of r.links) {
        expect(l.label.startsWith("Romans ")).toBe(true);
        expect(l.verses.length).toBeGreaterThan(0);
      }
    }
  });

  it("is empty for a pair with no links", async () => {
    const { pairEchoes } = await import("./xrefs");
    expect(pairEchoes("Gen", "Nope")).toEqual([]);
  });
});
