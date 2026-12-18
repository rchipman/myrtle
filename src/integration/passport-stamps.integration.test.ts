/**
 * Every path, walked stop by stop against the real content: finishing a stop
 * stamps that stop's own slot in the passport and no other (Rob, 2026-12-18:
 * Miriam's song done, Mount Tabor stamped, the Red Sea left blank).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { passportArcs } from "@/components/passport/path-arcs";
import { pathIndex, visiblePaths } from "@/lib/content/paths";
import { pathProgress } from "@/lib/progress/path";
import {
  _resetStoreForTests,
  getProgress,
  recordIdeaRead,
  recordQuizAnswer,
} from "@/lib/progress/store";
import { installBrowser } from "./browser-shim";

let browser: ReturnType<typeof installBrowser>;
beforeEach(() => {
  browser = installBrowser();
  _resetStoreForTests();
});
afterEach(() => browser.remove());

const AT = Date.UTC(2026, 11, 14, 12);

describe("each path's stamps land in their own slots", () => {
  for (const vp of visiblePaths()) {
    const path = pathIndex(vp.id);
    if (!path) continue;
    it(`${vp.id}: finishing stop n stamps stop n only`, () => {
      const flat = (arcs: ReturnType<typeof passportArcs>) =>
        (arcs ?? []).flatMap((a) => a.stops);
      // a slot for every stop; a path keyed by id lines up with its stops in order
      expect(flat(passportArcs(vp.id, [], [])).length).toBe(
        path.sessions.length,
      );
      if (vp.id !== "whole-story")
        expect(flat(passportArcs(vp.id, [], [])).map((x) => x.id)).toEqual(
          path.sessions.map((x) => x.id),
        );
      let t = AT;
      path.sessions.forEach((s, i) => {
        s.ideas.forEach((idea) => recordIdeaRead(idea, path.id, t++, s.id));
        for (const c of s.cards)
          c.questions.forEach((q) =>
            recordQuizAnswer({
              quiz: c.quiz,
              q,
              book: path.id,
              idea: c.idea,
              session: s.id,
              choice: 0,
              correct: true,
              at: t++,
              day: "2026-12-14",
            } as never),
          );
        const p = pathProgress(getProgress(), path);
        const arcs = passportArcs(vp.id, p.sessions, []);
        const got = flat(passportArcs(vp.id, p.sessions, [])).map((x) => x.got);
        expect(got).toEqual(path.sessions.map((_, j) => j <= i));
      });
    });
  }
});
