import { describe, expect, it } from "vitest";
import { woodGrain, type Plank } from "./wood-grain";

const BEAM: Plank = {
  x: 14,
  y: 26,
  w: 272,
  h: 30,
  along: "x",
  seed: 7,
  knot: 0.2,
};
const POST: Plank = { x: 25, y: 40, w: 10, h: 312, along: "y", seed: 3 };

const points = (d: string) =>
  [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);

describe("woodGrain", () => {
  it("draws the same plank the same way every time", () => {
    expect(woodGrain(BEAM)).toEqual(woodGrain(BEAM));
    expect(woodGrain(BEAM).dark).not.toBe(woodGrain({ ...BEAM, seed: 8 }).dark);
  });

  it.each([BEAM, POST])("keeps every line on the wood ($along)", (p) => {
    const g = woodGrain(p);
    const all = points(g.dark + g.light);
    expect(all.length).toBeGreaterThan(20);
    for (const [x, y] of all) {
      expect(x).toBeGreaterThanOrEqual(p.x);
      expect(x).toBeLessThanOrEqual(p.x + p.w);
      expect(y).toBeGreaterThanOrEqual(p.y);
      expect(y).toBeLessThanOrEqual(p.y + p.h);
    }
  });

  it("runs along the plank: upright on a post, level on a beam", () => {
    const run = (p: Plank) => {
      const [a, b] = points(woodGrain(p).dark);
      return Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? "x" : "y";
    };
    expect([run(BEAM), run(POST)]).toEqual(["x", "y"]);
  });

  it("has a knot only where one is asked for", () => {
    expect(woodGrain(BEAM).knot).toMatch(/A/);
    expect(woodGrain(POST).knot).toBe("");
  });
});
