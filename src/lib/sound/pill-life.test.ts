import { describe, expect, it } from "vitest";
import {
  PAUSED_AWAY_MS,
  PILL_START,
  pillAwayIn,
  pillGone,
  pillLife,
  type PillEvent,
} from "./pill-life";

const run = (...events: PillEvent[]) => events.reduce(pillLife, PILL_START);

describe("the corner sound pill's lifetime", () => {
  it("shows while sound plays", () => {
    const s = run({ type: "playing" });
    expect(pillGone(s, 10 * PAUSED_AWAY_MS)).toBe(false);
    expect(pillAwayIn(s, 0)).toBeNull();
  });

  it("slides away after two minutes paused, and back when sound plays", () => {
    const s = run({ type: "playing" }, { type: "paused", at: 1000 });
    expect(pillGone(s, 1000 + PAUSED_AWAY_MS - 1)).toBe(false);
    expect(pillAwayIn(s, 1000)).toBe(PAUSED_AWAY_MS);
    expect(pillGone(s, 1000 + PAUSED_AWAY_MS)).toBe(true);
    expect(pillGone(pillLife(s, { type: "playing" }), 1e9)).toBe(false);
  });

  it("keeps the first pause time, and a touch starts the count again", () => {
    const s = run({ type: "paused", at: 0 }, { type: "paused", at: 5000 });
    expect(s.pausedSince).toBe(0);
    const t = pillLife(s, { type: "touched", at: 60_000 });
    expect(pillGone(t, PAUSED_AWAY_MS)).toBe(false);
    expect(pillGone(t, 60_000 + PAUSED_AWAY_MS)).toBe(true);
    // a touch while playing changes nothing
    expect(run({ type: "playing" }, { type: "touched", at: 9 })).toEqual(
      PILL_START,
    );
  });

  it("goes at once when closed, until something plays", () => {
    const s = run({ type: "playing" }, { type: "closed" });
    expect(pillGone(s, 0)).toBe(true);
    expect(pillAwayIn(s, 0)).toBeNull();
    // the close stops the sound: the pause that follows keeps it away
    expect(pillGone(pillLife(s, { type: "paused", at: 1 }), 2)).toBe(true);
    expect(pillGone(pillLife(s, { type: "playing" }), 0)).toBe(false);
  });

  it("keeps a close when beds come back paused, which get their own two minutes", () => {
    // closed, then the widget's carried beds released and claimed paused
    const closed = run({ type: "playing" }, { type: "closed" });
    expect(pillGone(pillLife(closed, { type: "shown", at: 5 }), 6)).toBe(true);
    // a page's beds showing paused long after the last pause
    const old = run({ type: "paused", at: 0 }, { type: "shown", at: 1e6 });
    expect(pillGone(old, 1e6 + 1)).toBe(false);
    expect(pillGone(old, 1e6 + PAUSED_AWAY_MS)).toBe(true);
  });
});
