import { describe, expect, it } from "vitest";
import { EDGE_ON_S, LEAF_EASE, LEAF_TURN_S } from "./flip-passport";

/** Seconds into a turn at which the leaf is at half its angle (edge-on), by the turn's own easing. */
function halfway(): number {
  const [x1, y1, x2, y2] = LEAF_EASE;
  const at = (a: number, b: number, t: number) =>
    3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (at(y1, y2, m) < 0.5) lo = m;
    else hi = m;
  }
  return at(x1, x2, lo) * LEAF_TURN_S;
}

describe("a turning leaf is never undrawn mid-turn (opening-book-phone)", () => {
  it("swaps a face's visibility at the edge-on moment, not after it", () => {
    // later than edge-on, the face now turned toward the reader stays hidden:
    // the book blinks out for the gap (the cover, as it opens)
    expect(EDGE_ON_S).toBeLessThanOrEqual(halfway() + 0.01);
    expect(EDGE_ON_S).toBeGreaterThanOrEqual(halfway() - 0.05);
  });
});
