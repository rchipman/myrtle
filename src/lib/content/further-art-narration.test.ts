import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { kept } from "@/lib/narration-options";
import { findSession, visiblePath } from "./paths";
import { scriptFor } from "./path-scripts";
import { stopPictures } from "./slide-pictures";
import { visibleFacts } from "./site-content";
import { artKey, type NarrationPart } from "./stop-narration";

/**
 * go-further-pictures-narrated (Rob, 2026-12-23: "let's add narration to the
 * slide as well including the images"): every picture a Whole Story Go
 * further shows has its part, written, voiced and told where the sheet sets
 * it (after More to know, after the passage), full screen as a slide
 * picture's is. An aside: the Asides and Pictures described switches each
 * leave it out. Each maker's note is said once a path for a reader who
 * hears the Go furthers too.
 */
/** The paths whose Go further pictures are all told: the Whole Story, and
 * the 8 person and place paths since entity-paths-pictures-described (the 9
 * topic paths join as their gaps are filled, its part 2). */
const DESCRIBED_PATHS = [
  "whole-story",
  "abraham",
  "bethel",
  "elijah",
  "jerusalem",
  "joseph",
  "peter",
  "the-ark",
  "the-jordan",
  // topic-paths-further-pictures-described, first half (how-we-got-the-bible
  // has no Go further pictures, so only its slides are checked)
  "christmas",
  "easter-week",
  "jesus-in-the-old-testament",
  "the-parables",
  // topic-paths-further-pictures-rest
  "line-of-david",
  "women-of-the-bible",
  // topic-paths-pictures-described-rest
  "pauls-journeys",
  // topic-paths-pictures-exodus-a and -b
  "the-exodus",
];
/** Fewer Go further pictures than this on a path and the checks below
 * would pass on almost nothing. */
const FLOOR = (path: string) => (path === "whole-story" ? 90 : 4);

/** Paths whose older picture parts (narration-picture-both-views) carry no
 * claims entry, so whether each says its maker's note is unknown: the
 * maker-note check skips them (entity-paths-pictures-described wrote the
 * new parts on them to the order those older parts set). */
const NOTES_UNKNOWN = [
  "christmas",
  "easter-week",
  "how-we-got-the-bible",
  "jesus-in-the-old-testament",
  "line-of-david",
  "pauls-journeys",
  "the-exodus",
  "the-parables",
  "women-of-the-bible",
];
const MEDALLION = /\/art\/portraits\/[^?]*-medallion/;
const json = <T>(f: string) => JSON.parse(readFileSync(f, "utf8")) as T;
const allNotes = json<
  Record<string, Record<string, { maker: string | null; note: boolean }>>
>("content/art/slide-art-claims.json");

/** The road's stops, each side stop after the stop it leaves from. */
function stops(path: string) {
  const p = visiblePath(path)!;
  return p.sessions.flatMap((s) => [
    s.id,
    ...p.sideStops.filter((x) => x.after === s.id).map((x) => x.id),
  ]);
}

type Clip = Extract<NarrationPart, { kind: "clip" }>;
const clips = (parts: NarrationPart[] = []) =>
  parts.filter((p): p is Clip => p.kind === "clip");

/** The order a stop's steps are heard in: the opening, each idea's deck
 * then its Go further, the spotlight. */
const heardOrder = (script: Record<string, NarrationPart[]>) => [
  "where",
  ...Object.keys(script)
    .filter((s) => /^(read|further)-\d+$/.test(s))
    .sort((a, b) => {
      const n = (s: string) => +s.split("-")[1] * 2 + +s.startsWith("further");
      return n(a) - n(b);
    }),
  "spotlight",
];

describe.each(DESCRIBED_PATHS)(
  "%s: the Go further pictures are narrated",
  { timeout: 60_000 },
  (PATH) => {
    const narration = json<{
      stops: Record<string, { art?: Record<string, string> }>;
    }>(`content/paths/narration/${PATH}.json`);
    const manifest = json<Record<string, unknown>>(
      `data/audio/narration/${PATH}.json`,
    );
    const notes = allNotes[PATH] ?? {};
    const all = stops(PATH).map((stop) => {
      const found = findSession(stop)!;
      const script = scriptFor(found)!;
      const spot = found.session.spotlight;
      const fact =
        spot?.kind === "fact"
          ? visibleFacts().find((f) => f.id === spot.id)
          : undefined;
      const { further } = stopPictures(found.session, script, fact?.image);
      return { stop, script, further };
    });

    it("tells every Go further picture after the section the sheet sets it by", () => {
      const gaps: string[] = [];
      let n = 0;
      for (const { stop, script, further } of all)
        further.forEach((imgs, i) => {
          const step = `further-${i + 1}`;
          const parts = script[step] ?? [];
          // a clip's file name, without its ?v= hash
          const src = (p: NarrationPart) =>
            p.kind === "clip"
              ? p.src.split("?")[0].split("/").pop()
              : undefined;
          // the lead-ins into the passage and into Evidence (or the hand-off)
          // (_further/<idea>/passage.mp3, or <stop>--passage.mp3)
          const passage = parts.findIndex((p) =>
            /(^|--)passage\.mp3$/.test(src(p) ?? ""),
          );
          const after = parts.findIndex((p) =>
            /(^|--)(evidence|handoff)\.mp3$/.test(src(p) ?? ""),
          );
          // a Go further whose passage lead-in isn't voiced yet (Ruth's,
          // 2026-12-24) is placed by the sheet alone: no order to check
          const ordered = passage >= 0 && after >= 0;
          imgs.forEach((img, j) => {
            if (MEDALLION.test(img.src)) return;
            n++;
            const where = `${stop} ${step} ${img.src}`;
            if (!narration.stops[stop]?.art?.[img.src])
              return gaps.push(`${where}: unwritten`);
            if (!manifest[`${stop}/${artKey(img.src)}`])
              return gaps.push(`${where}: unvoiced`);
            const at = parts.findIndex(
              (p) => p.kind === "clip" && p.picture === img.src,
            );
            if (at < 0) return gaps.push(`${where}: not told`);
            // the first after More to know, before the passage; the second
            // after the passage, before Evidence
            if (ordered && j === 0 && at > passage)
              gaps.push(`${where}: after the passage`);
            if (ordered && j === 1 && (at < passage || at > after))
              gaps.push(`${where}: not after the passage`);
            const c = parts[at] as Clip;
            if (!c.aside) gaps.push(`${where}: not an aside`);
            if (img.swap && c.pictureSwap !== img.swap.src)
              gaps.push(`${where}: no swap`);
          });
        });
      expect(gaps).toEqual([]);
      // a floor, so the check never passes on no pictures (95 on the Whole
      // Story and 5 on Bethel since further-picture-by-verses dropped the
      // chapter pictures from outside the verses read)
      expect(n).toBeGreaterThan(FLOOR(PATH));
    });

    it("leaves them out with Asides off or Pictures described off", () => {
      const heard: string[] = [];
      let n = 0;
      for (const { stop, script } of all)
        for (const [step, parts] of Object.entries(script)) {
          if (!step.startsWith("further-")) continue;
          for (const c of clips(parts)) {
            if (!c.picture) continue;
            n++;
            if (
              kept(c, { asides: false, pictureTalk: true }) ||
              kept(c, { asides: true, pictureTalk: false })
            )
              heard.push(`${stop} ${c.picture}`);
          }
        }
      expect(heard).toEqual([]);
      // with no Go further picture clips this would pass on nothing
      expect(n).toBeGreaterThan(FLOOR(PATH));
    });

    it.skipIf(NOTES_UNKNOWN.includes(PATH))(
      "says each maker's note once a path, Go furthers heard too",
      () => {
        // a Go further part, heard only with the asides on, carries the note
        // until every reader's view has met the maker on the way there; a
        // note that meets a maker some views met already tells new things of
        // them (the review agents check that)
        const met = { ai: new Set<string>(), plain: new Set<string>() };
        const wrong: string[] = [];
        let checked = 0;
        for (const { stop, script } of all)
          for (const step of heardOrder(script))
            for (const c of clips(script[step]).filter((c) => c.picture)) {
              const n = notes[`${stop} ${c.picture}`];
              if (!n?.maker) continue;
              const views = c.view ? [c.view] : (["ai", "plain"] as const);
              const unmet = views.filter((v) => !met[v].has(n.maker!));
              if (step.startsWith("further-")) {
                checked++;
                if (n.note && !unmet.length)
                  wrong.push(`${stop} ${c.picture}: ${n.maker} again`);
                if (!n.note && unmet.length)
                  wrong.push(`${stop} ${c.picture}: ${n.maker} unmet`);
              }
              for (const v of views) met[v].add(n.maker);
            }
        // only the Job side stop meets La Tour before Matthew 1's picture, and
        // a reader may pass it by, so the note is said (la-tour-notes-first-telling)
        expect(wrong).toEqual(
          PATH === "whole-story"
            ? [
                "he-is-risen /art/chapters/matt-1.webp: Georges de La Tour again",
              ]
            : [],
        );
        // Go further parts whose maker is known: none would pass on nothing
        expect(checked).toBeGreaterThan(PATH === "whole-story" ? 20 : 2);
      },
    );
  },
);
