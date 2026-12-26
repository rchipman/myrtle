import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { findSession, visiblePath } from "./paths";
import { scriptFor } from "./path-scripts";
import { ideaBackdrop, stopPictures } from "./slide-pictures";
import { visibleFacts } from "./site-content";
import { workOf } from "@/lib/picture-work";
import { parseRef } from "@/lib/bible/reference";
import { ideaPageArt } from "@/lib/idea-art";

/**
 * go-further-no-repeat-pictures (Rob, 2026-12-23: "make sure no images
 * repeat there - I saw the same painting as earlier in go further"): across
 * one Whole Story stop no picture shows on two slides. Built from the lists
 * the page renders (stopPictures): the opening, each deck card, the
 * spotlight and each Go further. A person's medallion opening each of their
 * ideas is their face, as a chip is, so it may show on more than one.
 */
const MEDALLION = /^\/art\/portraits\/.*-medallion\.webp$/;

/**
 * go-further-same-picture-two-files: one painting saved under two names
 * (Bloch's Sermon on the Mount as upside-down-kingdom's stop picture and as
 * Matthew's idea picture; Galle after Heemskerck's Stephen as Acts 6's
 * chapter picture and as an idea picture) is one picture. Every file the
 * content credits, read straight from content/, keyed by the source record
 * it was cut from.
 */
const workBySrc = new Map<string, string>();
const index = (o: unknown): void => {
  if (Array.isArray(o)) return o.forEach(index);
  if (!o || typeof o !== "object") return;
  const r = o as { src?: unknown; sourceUrl?: unknown };
  if (typeof r.src === "string" && typeof r.sourceUrl === "string")
    workBySrc.set(r.src, workOf({ src: r.src, sourceUrl: r.sourceUrl }));
  Object.values(o).forEach(index);
};
const jsonFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? jsonFiles(join(dir, e.name))
      : e.name.endsWith(".json")
        ? [join(dir, e.name)]
        : [],
  );
for (const file of jsonFiles("content"))
  index(JSON.parse(readFileSync(file, "utf8")));
const work = (src: string) => workBySrc.get(src) ?? src;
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
    // by the work each file shows, so two files of one painting are one
    const on = new Map<string, Set<string>>();
    for (const [slide, srcs] of slides)
      for (const src of srcs)
        if (!MEDALLION.test(src))
          on.set(work(src), (on.get(work(src)) ?? new Set()).add(slide));
    const twice = [...on].filter(([, s]) => s.size > 1);
    expect(twice.map(([w, s]) => `${w} on ${[...s].join(", ")}`)).toEqual([]);
    // nor the painting faded behind a Read step, in any of its files
    const behind = new Set(
      session.ideaViews.flatMap((k) => {
        const img = ideaBackdrop(k);
        return img ? [work(img.src)] : [];
      }),
    );
    expect(further.flat().filter((img) => behind.has(work(img.src)))).toEqual(
      [],
    );
    // the open sheet sets at most two pictures between its sections
    for (const imgs of further) expect(imgs.length).toBeLessThanOrEqual(2);
  });
});

/**
 * further-picture-by-verses (from idea-212): a Go further's chapter picture
 * shows the passage read, not the chapter before it. Abraham's call reads
 * Gen 11:27-12:9 and showed Bruegel's Tower of Babel (Gen 11:1-9). A chapter
 * picture shows only where the verses it shows (its `verses`) meet a passage
 * the idea sends the reader to, or, with none, where a passage starts its
 * chapter; the idea's own art is its own. Read straight from content/.
 */
const chapterPictures = new Map(
  Object.entries(
    (
      JSON.parse(readFileSync("content/art/chapters.json", "utf8")) as {
        chapters: Record<string, { src: string; verses?: [number, number] }>;
      }
    ).chapters,
  ).map(([chapter, img]) => [img.src, { chapter, verses: img.verses }]),
);

describe("a Whole Story Go further's chapter picture is from the verses read", () => {
  it("abrahams-call shows no Babel", () => {
    const found = findSession("abrahams-call")!;
    const { further } = stopPictures(found.session, scriptFor(found));
    expect(further.flat().map((img) => img.src)).not.toContain(
      "/art/ideas/genesis/bruegel-babel.webp",
    );
  });

  it.each(stops)("%s", (id) => {
    const found = findSession(id)!;
    const { session } = found;
    const { further } = stopPictures(session, scriptFor(found));
    const outside = session.ideaViews.flatMap((k, i) => {
      const own = new Set(
        ideaPageArt(k.book, k.id).flatMap((s) =>
          s.image ? [s.image.src] : [],
        ),
      );
      const ranges = k.whereToRead.flatMap(
        (ref) => parseRef(ref)?.ranges ?? [],
      );
      return (further[i] ?? []).flatMap((img) => {
        const pic = chapterPictures.get(img.src);
        if (!pic || own.has(img.src)) return [];
        const read = ranges.some((r) => {
          if (`${r.start.book} ${r.start.chapter}` !== pic.chapter)
            return false;
          if (!pic.verses) return r.start.verse === 1;
          const last =
            r.end.chapter === r.start.chapter ? r.end.verse : Infinity;
          return pic.verses[0] <= last && pic.verses[1] >= r.start.verse;
        });
        return read ? [] : [`${k.id}: ${pic.chapter} (${img.src})`];
      });
    });
    expect(outside).toEqual([]);
  });
});
