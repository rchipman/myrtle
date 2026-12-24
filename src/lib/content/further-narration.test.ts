import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { hasFurther } from "@/lib/idea-cards";
import { kept } from "@/lib/narration-options";
import { findSession, visiblePath } from "./paths";
import { scriptFor } from "./path-scripts";
import { passageReadings, type NarrationPart } from "./stop-narration";
import { evidenceOrder } from "./footnotes";

/**
 * go-further-narrated (Rob, 2026-12-23: "let's add narration to the slide as
 * well"): on every Whole Story stop with a Go further, after the invitation
 * and Play the narrator reads each section as shown (More to know's
 * paragraphs, the passages, Evidence's lines), lit where the page shows
 * them, then hands on. With the asides off only today's invitation and its
 * stop are left.
 */
const path = visiblePath("whole-story")!;
const stops = [...path.sessions, ...path.sideStops].map((s) => s.id);
const on = { pictureTalk: true, asides: true };
const off = { pictureTalk: true, asides: false };
const at = (p: NarrationPart) => (p.kind === "pause" ? undefined : p.at);

describe("a Whole Story Go further is read aloud as shown", () => {
  it.each(stops)("%s", (id) => {
    const found = findSession(id)!;
    const script = scriptFor(found)!;
    found.session.ideaViews.forEach((k, i) => {
      if (!hasFurther(k)) return;
      const parts = script[`further-${i + 1}`];
      const wait = parts.findIndex((p) => p.kind === "pause" && p.wait);
      expect(wait).toBeGreaterThan(0);
      const heard = parts.filter((p) => kept(p, on));
      // with the asides on: the read-aloud invitation, not today's
      expect(heard.filter((p) => p.kind === "clip" && p.further).length).toBe(
        1,
      );
      const blocks = heard.map(at);
      expect(blocks).toEqual(
        expect.arrayContaining([
          ...k.deeper.map((_, n) => `further:deeper-${n + 1}`),
          ...evidenceOrder(k.claims).map((_, n) => `further:claim-${n + 1}`),
          ...k.whereToRead
            .filter((r) => passageReadings(r).length)
            .map((r) => `verse:${r}`),
        ]),
      );
      // every passage plays in full, chapter by chapter
      for (const r of k.whereToRead)
        expect(passageReadings(r).length, r).toBeGreaterThan(0);
      // the reading comes after the stop, the hand-off last
      expect(parts.slice(0, wait).every((p) => p.kind !== "verses")).toBe(true);
      const last = heard.at(-1)!;
      expect(last.kind === "clip" && last.src).toMatch(
        /\/_further--[^/]+\/handoff\.mp3/,
      );
      // with them off: today's invitation and the stop, nothing read
      const plain = parts.filter(
        (p) => kept(p, off) && !(p.kind === "pause" && p.breath),
      );
      expect(plain.map((p) => p.kind)).toEqual(["clip", "pause"]);
    });
  });
});
