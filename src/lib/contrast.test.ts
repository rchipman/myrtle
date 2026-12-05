import { describe, expect, it } from "vitest";
import { contrast, toHex } from "./contrast";

describe("contrast", () => {
  it("matches the WCAG reference values", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });
  it("normalises computed colors", () => {
    expect(toHex("rgb(243, 236, 221)")).toBe("#f3ecdd");
    expect(toHex("#abc")).toBe("#aabbcc");
    expect(toHex("transparent")).toBeNull();
  });
});
