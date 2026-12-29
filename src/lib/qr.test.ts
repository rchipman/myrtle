import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { readQr } from "../../e2e/read-qr";
import { qrModules, qrPath } from "./qr";
import { visibleBooks, visibleIdeas } from "./content/site-content";
import { ideaPageHref } from "./idea-href";
import { SITE_URL } from "./site";

describe("qrModules", () => {
  it("reads back to the group page's address", () => {
    expect(readQr(qrModules(`${SITE_URL}/groups`))).toBe(
      "https://myrtlebible.org/groups",
    );
  });

  it("takes the smallest size that holds the text, and refuses more", () => {
    for (const [text, size] of [
      ["a", 29],
      ["é", 29],
      ["x".repeat(42), 29],
      ["x".repeat(43), 33],
      ["x".repeat(62), 33],
      ["x".repeat(63), 37],
      ["x".repeat(84), 37],
    ] as const) {
      const modules = qrModules(text);
      expect(modules).toHaveLength(size);
      expect(readQr(modules)).toBe(text);
    }
    expect(() => qrModules("x".repeat(85))).toThrow("over 84 bytes");
  });

  it("holds every key idea's address", () => {
    const urls = visibleBooks().flatMap((b) =>
      visibleIdeas(b.id).map((i) => `${SITE_URL}${ideaPageHref(b.id, i.id)}`),
    );
    expect(urls.length).toBeGreaterThan(700);
    for (const url of urls) expect(readQr(qrModules(url))).toBe(url);
  });

  it("has a test that notices one wrong square", () => {
    const modules = qrModules("a");
    modules[28][28] = !modules[28][28];
    expect(() => readQr(modules)).toThrow("correction bytes");
  });
});

describe("qrPath", () => {
  it("draws every black square and no other", () => {
    const { size, path } = qrPath("a");
    const drawn = Array.from({ length: size }, () =>
      new Array<boolean>(size).fill(false),
    );
    for (const [, x, y, run] of path.matchAll(/M(\d+) (\d+)h(\d+)/g))
      for (let i = 0; i < Number(run); i++)
        drawn[Number(y)][Number(x) + i] = true;
    expect(drawn).toEqual(qrModules("a"));
  });
});
