import { describe, expect, it } from "vitest";
import { readQr } from "../../e2e/read-qr";
import { QR_SIZE, qrModules, qrPath } from "./qr";
import { SITE_URL } from "./site";

describe("qrModules", () => {
  it("reads back to the group page's address", () => {
    expect(readQr(qrModules(`${SITE_URL}/groups`))).toBe(
      "https://myrtlebible.org/groups",
    );
  });

  it("holds anything from one byte to 42, and refuses more", () => {
    for (const text of ["a", "é", "x".repeat(42)])
      expect(readQr(qrModules(text))).toBe(text);
    expect(() => qrModules("x".repeat(43))).toThrow("over 42 bytes");
  });

  it("has a test that notices one wrong square", () => {
    const modules = qrModules("a");
    modules[28][28] = !modules[28][28];
    expect(() => readQr(modules)).toThrow("correction bytes");
  });
});

describe("qrPath", () => {
  it("draws every black square and no other", () => {
    const drawn = Array.from({ length: QR_SIZE }, () =>
      new Array<boolean>(QR_SIZE).fill(false),
    );
    for (const [, x, y, run] of qrPath("a").matchAll(/M(\d+) (\d+)h(\d+)/g))
      for (let i = 0; i < Number(run); i++)
        drawn[Number(y)][Number(x) + i] = true;
    expect(drawn).toEqual(qrModules("a"));
  });
});
