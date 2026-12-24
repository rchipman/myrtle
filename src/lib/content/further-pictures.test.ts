import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { findSession, visiblePath } from "./paths";
import { scriptFor } from "./path-scripts";
import { ideaBackdrop, stopPictures } from "./slide-pictures";
import { visibleFacts } from "./site-content";

/**
 * go-further-no-repeat-pictures (Rob, 2026-12-23: "make sure no images
 * repeat there - I saw the same painting as earlier in go further"): across
 * one Whole Story stop no picture shows on two slides. Built from the lists
 * the page renders (stopPictures): the opening, each deck card, the
 * spotlight and each Go further. A person's medallion opening each of their
 * ideas is their face, as a chip is, so it may show on more than one.
 */
const MEDALLION = /^\/art\/portraits\/.*-medallion\.webp$/;
const path = visiblePath("whole-story")!;
const stops = [...path.sessions, ...path.sideStops].map((s) => s.id);

describe("a Whole Story stop shows each picture once", () => {
  it("has its 40 stops", () => expect(stops.length).toBe(40));

  it.each(stops)("%s", (id) => {
    const found = findSession(id)!;
    const { session } = found;
    const script = scriptFor(found);
    const spot = session.spotlight;
    const fact =
      spot?.kind === "fact"
        ? visibleFacts().find((f) => f.id === spot.id)
        : undefined;
    const {
      slides: decks,
      spotlight,
      further,
    } = stopPictures(session, script, fact?.image);
    // one slide's pictures each: the opening (both views on one slide),
    // each deck card, the spotlight, each Go further
    const slides = new Map<string, string[]>();
    const put = (slide: string, src: string) =>
      slides.set(slide, [...(slides.get(slide) ?? []), src]);
    for (const p of decks) put(`${p.step}:${p.card ?? 0}`, p.src);
    if (spotlight) put("spotlight", spotlight.src);
    further.forEach((imgs, i) =>
      imgs.forEach((img) => put(`further-${i + 1}`, img.src)),
    );
    const on = new Map<string, Set<string>>();
    for (const [slide, srcs] of slides)
      for (const src of srcs)
        on.set(src, (on.get(src) ?? new Set()).add(slide));
    const twice = [...on].filter(
      ([src, s]) => s.size > 1 && !MEDALLION.test(src),
    );
    expect(twice.map(([src, s]) => `${src} on ${[...s].join(", ")}`)).toEqual(
      [],
    );
    // nor the painting faded behind a Read step
    const behind = new Set(
      session.ideaViews.flatMap((k) => ideaBackdrop(k)?.src ?? []),
    );
    expect(further.flat().filter((img) => behind.has(img.src))).toEqual([]);
    // the open sheet sets at most two pictures between its sections
    for (const imgs of further) expect(imgs.length).toBeLessThanOrEqual(2);
  });
});
