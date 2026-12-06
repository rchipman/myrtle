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
