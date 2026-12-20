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
import { pathsDone } from "@/lib/progress/rules";
import { journeyCatalog } from "@/lib/content/site-content";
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
        const got = flat(passportArcs(vp.id, p.sessions, [])).map((x) => x.got);
        expect(got).toEqual(path.sessions.map((_, j) => j <= i));
      });
    });
  }
});

/**
 * Rob's picture (2026-12-18): Mamre and Mount Tabor stamped, the Red Sea
 * blank. The stamps follow each stop's own records, so a stop whose read
 * never counted (under 20 seconds on screen, or the window not in focus)
 * stays blank behind a finished one. A card won on the stop now counts as
 * its idea read, so the Red Sea stamps from the records already kept.
 */
describe("Women of the Bible: a stop's card won, its read not counted", () => {
  const walk = (stops: string[], skipReads: string[], skipCards: string[]) => {
    const path = pathIndex("women-of-the-bible")!;
    let t = AT;
    for (const s of path.sessions.filter((x) => stops.includes(x.id))) {
      s.ideas
        .filter((idea) => !skipReads.includes(idea))
        .forEach((idea) => recordIdeaRead(idea, path.id, t++, s.id));
      for (const c of s.cards.filter((x) => !skipCards.includes(x.idea)))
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
    }
    const p = pathProgress(getProgress(), path);
    return passportArcs(path.id, p.sessions, [])![0].stops.map((x) => x.got);
  };
  const three = ["sarah-laughs", "miriam-sings", "deborah-judges"];

  it("stamps the Red Sea when its card was won though a read never counted", () => {
    expect(walk(three, ["a-new-king"], [])).toEqual([true, true, true]);
    // the path award counts the same three stops as the passport
    expect(
      pathsDone(getProgress(), journeyCatalog()).get("women-of-the-bible")
        ?.done,
    ).toBe(3);
  });

  it("stamps the Red Sea from the cards alone, Tabor not yet", () => {
    expect(
      walk(three.slice(0, 2), ["a-new-king", "through-the-sea"], []),
    ).toEqual([true, true, false]);
  });

  it("leaves it blank while its card is still to win and its read uncounted", () => {
    expect(walk(three, ["a-new-king"], ["a-new-king"])).toEqual([
      true,
      false,
      true,
    ]);
  });
});
