import { describe, expect, it } from "vitest";
import { position } from "./chip-hover-card";

const view = { w: 1000, h: 800 };
const card = { w: 320, h: 200 };

describe("hover card placement", () => {
  it("sits under the chip, at its left edge, when it fits", () => {
    expect(position({ left: 100, top: 100, bottom: 120 }, card, view)).toEqual({
      left: 100,
      top: 126,
    });
  });
  it("flips above a chip near the bottom", () => {
    const at = position({ left: 100, top: 700, bottom: 720 }, card, view);
    expect(at.top).toBe(700 - 6 - 200);
  });
  it("stays inside the right edge", () => {
    expect(
      position({ left: 900, top: 100, bottom: 120 }, card, view).left,
    ).toBe(1000 - 8 - 320);
  });
  it("stays inside the left edge", () => {
    expect(
      position({ left: -40, top: 100, bottom: 120 }, card, view).left,
    ).toBe(8);
  });
  it("is kept on screen when it fits neither above nor below", () => {
    const tall = { w: 320, h: 700 };
    const at = position({ left: 100, top: 300, bottom: 320 }, tall, view);
    expect(at.top).toBeGreaterThanOrEqual(8);
    expect(at.top + 700).toBeLessThanOrEqual(800 - 8);
  });
});
