import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { pathStops } from "./path-stops";
import {
  findSession,
  pathIndex,
  roadAfter,
  sessionIds,
  visiblePath,
} from "./paths";

// reads the whole content tree on first call: slow when the machine is busy
describe("The Whole Story's side stops", { timeout: 30_000 }, () => {
  it("are shown, and the road keeps its 29 steps", () => {
    const p = visiblePath("whole-story")!;
    expect(p.sessions).toHaveLength(29);
    expect(p.sideStops).toHaveLength(11);
    const road = new Set(p.sessions.map((s) => s.id));
    for (const s of p.sideStops) {
      expect(road.has(s.id)).toBe(false);
      expect(road.has(s.after)).toBe(true);
      expect(s.ideaViews.length).toBeGreaterThan(0);
    }
  });

  it("each opens at its own /path/<id> and leads back to the road", () => {
    const p = visiblePath("whole-story")!;
    const ids = new Set(sessionIds());
    for (const s of p.sideStops) {
      expect(ids.has(s.id)).toBe(true);
      const found = findSession(s.id);
      expect(found).toMatchObject({ side: true });
      expect(found!.n).toBe(p.sessions.findIndex((x) => x.id === s.after) + 1);
      const back = roadAfter(p, s);
      const at = p.sessions.findIndex((x) => x.id === s.after);
      expect(back?.id ?? null).toBe(p.sessions[at + 1]?.id ?? null);
    }
  });

  it("stay off the road in the index and on the board", () => {
    const info = pathIndex("whole-story")!;
    expect(info.sessions).toHaveLength(29);
    expect(info.sideStops).toHaveLength(11);
    const stops = pathStops("whole-story");
    expect(stops).toHaveLength(29);
    expect(stops.flatMap((s) => s.side ?? [])).toHaveLength(11);
  });
});
