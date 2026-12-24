import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { hasFurther, readsInScripture } from "@/lib/idea-cards";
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

// A passage across chapters (flood-and-covenant's Gen 6:9-9:17) lights
// every chapter's verses: each window names its chapter, as the page's
// verse numbers start again in each, and no verse is left dark because
// its number was read in a chapter before.
describe("a Go further passage across chapters", () => {
  it("lights every chapter, each by its place in the quote", () => {
    const parts = passageReadings("Gen 6:9-9:17");
    expect(parts.map((p) => p.kind === "verses" && [p.ref, p.run])).toEqual([
      ["Gen 6:9-22", 0],
      ["Gen 7:1-24", 1],
      ["Gen 8:1-22", 2],
      ["Gen 9:1-17", 3],
    ]);
    for (const p of parts)
      if (p.kind === "verses")
        expect(p.times?.every((t) => t.at !== null)).toBe(true);
  });
  it("leaves a one-chapter passage as it was", () => {
    const [p] = passageReadings("Gen 22:1-19");
    expect(p.kind === "verses" && p.run).toBeUndefined();
  });
});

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
          ...(readsInScripture(k) ? [] : k.whereToRead)
            .filter((r) => passageReadings(r).length)
            .map((r) => `verse:${r}`),
        ]),
      );
      // where the sheet shows only links to its passages (the Ruth
      // pilot), none is read: every word heard is on the page
      if (readsInScripture(k))
        expect(heard.some((p) => p.kind === "verses")).toBe(false);
      // every passage plays in full, chapter by chapter
      for (const r of k.whereToRead)
        expect(passageReadings(r).length, r).toBeGreaterThan(0);
      // the reading comes after the stop, the hand-off last
      // before Play only the invitations; every reading after it
      expect(
        parts
          .slice(0, wait)
          .every(
            (p) => p.kind === "pause" || (p.kind === "clip" && !!p.further),
          ),
      ).toBe(true);
      expect(
        parts.slice(wait + 1).filter((p) => p.kind !== "pause").length,
      ).toBe(heard.filter((p) => p.kind !== "pause").length - 1);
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
