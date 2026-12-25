import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { hasFurther, readsInScripture } from "@/lib/idea-cards";
import { kept } from "@/lib/narration-options";
import { existsSync } from "node:fs";
import { findSession, visiblePath, visiblePaths } from "./paths";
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
 *
 * rollout-further-reflect (Rob, 2026-12-24: "these pages were not read on
 * the how we got the bible narration"): every other path's Go furthers are
 * read the same way, a group at a time; NOT_YET is the paths still to come
 * (rollout-further-entity-paths, rollout-further-topics-a), and every path
 * is in one list or the other.
 */
const NOT_YET = [
  "abraham",
  "bethel",
  "elijah",
  "jerusalem",
  "joseph",
  "peter",
  "the-ark",
  "the-jordan",
  "christmas",
  "easter-week",
  "line-of-david",
  "the-parables",
  "women-of-the-bible",
];
// every path a reader can open, so a path with no narration fails here
// rather than slipping past both lists (rollout-further-reflect review)
const all = visiblePaths().map((p) => p.id);
const voiced = all.filter((id) => !NOT_YET.includes(id));
const stops = voiced.flatMap((id) => {
  const path = visiblePath(id)!;
  return [...path.sessions, ...path.sideStops].map((s) => s.id);
});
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

describe("every path is read aloud or still to come", () => {
  it("lists only paths there are", () => {
    expect(NOT_YET.filter((id) => !all.includes(id))).toEqual([]);
    expect(voiced).toContain("whole-story");
    expect(new Set(NOT_YET).size).toBe(NOT_YET.length);
    // every path has a narration file
    expect(
      all.filter((id) => !existsSync(`content/paths/narration/${id}.json`)),
    ).toEqual([]);
  });
});

describe("a Path stop's Go further is read aloud as shown", () => {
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

// Reflect, on every path: the bridge out, the question, and the stop that
// waits for Play (rollout-further-reflect)
describe("a Path stop's Reflect is read aloud", () => {
  const every = all.flatMap((id) => {
    const path = visiblePath(id)!;
    return [...path.sessions, ...path.sideStops].map((s) => s.id);
  });
  it.each(every)("%s", (id) => {
    const found = findSession(id)!;
    const parts = scriptFor(found)!.reflect;
    const clips = parts.filter((p) => p.kind === "clip");
    if (found.session.reflect)
      expect(clips.some((p) => at(p) === "reflect")).toBe(true);
    if (found.session.bridge?.after)
      expect(clips.some((p) => at(p) === "bridge-after")).toBe(true);
    expect(parts.some((p) => p.kind === "pause" && p.wait)).toBe(true);
  });
});
