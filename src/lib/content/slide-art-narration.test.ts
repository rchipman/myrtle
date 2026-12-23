import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { findSession, visiblePath } from "./paths";
import { scriptFor } from "./path-scripts";
import { slidePictures } from "./slide-pictures";
import { artKey, type NarrationPart } from "./stop-narration";

/**
 * slide-art-narration (Rob, 2026-12-22: "for the image, we should say [who]
 * created it ... a small about them ... if same artist multiple times, dont
 * repeat ... and then describe hte painting and HOW IT RELATES TO THE
 * SLIDE"): every Whole Story slide picture has its part, voiced, placed
 * after the words on its card, and each maker's note is said once a path.
 */
const PATH = "whole-story";
const STAND_IN = /\/art\/portraits\/placeholder-/;
const json = <T>(f: string) => JSON.parse(readFileSync(f, "utf8")) as T;
const narration = json<{
  stops: Record<string, { art?: Record<string, string> }>;
}>(`content/paths/narration/${PATH}.json`);
const manifest = json<Record<string, unknown>>(
  `data/audio/narration/${PATH}.json`,
);
const notes = json<{
  [PATH]: Record<
    string,
    {
      maker: string | null;
      note: boolean;
      claims: { text: string; certainty: string; sources?: string[] }[];
    }
  >;
}>("content/art/slide-art-claims.json")[PATH];
const fit = json<Record<string, Record<string, { src: string }[]>>>(
  "content/art/slide-fit.json",
)[PATH];

/** The road's stops, each side stop after the stop it leaves from. */
function stops() {
  const p = visiblePath(PATH)!;
  return p.sessions.flatMap((s) => [
    s.id,
    ...p.sideStops.filter((x) => x.after === s.id).map((x) => x.id),
  ]);
}

const clips = (parts: NarrationPart[] = []) =>
  parts.filter(
    (p): p is Extract<NarrationPart, { kind: "clip" }> => p.kind === "clip",
  );

describe(
  "The Whole Story's slide pictures are narrated",
  { timeout: 60_000 },
  () => {
    const all = stops().map((stop) => {
      const found = findSession(stop)!;
      const script = scriptFor(found)!;
      return { stop, found, script };
    });

    it("every picture on a slide has its part, written and voiced, on its step", () => {
      const gaps: string[] = [];
      for (const { stop, found, script } of all) {
        const pics = [
          ...slidePictures(found.session, script),
          ...(fit[`${stop}/spotlight`] ?? []).map((f) => ({
            step: "spotlight",
            src: f.src,
          })),
        ];
        const told = new Map<string, string>();
        for (const [step, parts] of Object.entries(script))
          for (const c of clips(parts))
            if (c.picture) told.set(c.picture, told.get(c.picture) ?? step);
        for (const p of pics) {
          // a faceless stand-in medallion has no part
          // (narration-no-medallion-descriptions)
          if (STAND_IN.test(p.src)) continue;
          if (!narration.stops[stop]?.art?.[p.src])
            gaps.push(`${stop} ${p.src}: unwritten`);
          else if (!manifest[`${stop}/${artKey(p.src)}`])
            gaps.push(`${stop} ${p.src}: unvoiced`);
          else if (!told.has(p.src)) gaps.push(`${stop} ${p.src}: not played`);
        }
        // told once, on the first step that shows it
        const first = new Map<string, string>();
        for (const p of pics) if (!first.has(p.src)) first.set(p.src, p.step);
        for (const [src, step] of told)
          if (first.get(src) && first.get(src) !== step)
            gaps.push(
              `${stop} ${src}: told on ${step}, shown first on ${first.get(src)}`,
            );
      }
      expect(gaps).toEqual([]);
    });

    it("never describes a stand-in medallion, always a real portrait's", () => {
      const played: string[] = [];
      const missing: string[] = [];
      for (const { stop, found, script } of all) {
        for (const parts of Object.values(script))
          for (const c of clips(parts))
            if (c.picture && STAND_IN.test(c.picture))
              played.push(`${stop} ${c.picture}`);
        const told = new Set(
          Object.values(script).flatMap((parts) =>
            clips(parts).flatMap((c) => (c.picture ? [c.picture] : [])),
          ),
        );
        for (const p of slidePictures(found.session, script))
          if (/\/art\/portraits\/(sketch|stage)-.*-medallion/.test(p.src))
            if (!told.has(p.src)) missing.push(`${stop} ${p.src}`);
      }
      expect(played).toEqual([]);
      expect(missing).toEqual([]);
    });

    it("tells a picture after the words on its card", () => {
      const { script } = all.find((s) => s.stop === "in-the-beginning")!;
      const read = clips(script["read-1"]).map((c) =>
        c.picture
          ? `picture ${c.picture.split("/").pop()}`
          : c.src.split("/").pop(),
      );
      // the idea's medallion after the idea; a reading's picture after it
      const idea = read.findIndex((x) => x?.startsWith("_idea--"));
      expect(read[idea + 1]).toMatch(/^picture /);
      const verses = script["read-1"].findIndex(
        (p) => p.kind === "verses" && p.ref === "Gen 1:1-3",
      );
      const after = script["read-1"]
        .slice(verses + 1)
        .find((p) => p.kind === "clip") as Extract<
        NarrationPart,
        { kind: "clip" }
      >;
      expect(after.picture).toBe(
        "/art/ideas/genesis/raphael-creation-of-the-animals.webp",
      );
    });

    it("tells the opening's sketch with AI art on and its painting with it off, in place of the picture line", () => {
      for (const { stop, found, script } of all) {
        const where = clips(script.where);
        const { sketch, picture } = found.session;
        // a stop whose opening shows a picture tells it in place of the line
        if (where.some((c) => c.picture))
          expect(
            where.some((c) => c.src.endsWith("--picture.mp3")),
            stop,
          ).toBe(false);
        if (sketch?.src && picture?.src) {
          expect(where.find((c) => c.picture === sketch.src)?.view, stop).toBe(
            "ai",
          );
          expect(where.find((c) => c.picture === picture.src)?.view, stop).toBe(
            "plain",
          );
        }
      }
    });

    it("says the note on each maker once a path, where the path first meets them", () => {
      // by the readers who heard it: the opening's sketch is told with AI art
      // on, its painting with it off, so a part both hear is a first meeting
      // until both kinds of reader have met the maker
      const met = { ai: new Set<string>(), plain: new Set<string>() };
      const wrong: string[] = [];
      for (const { stop, script } of all) {
        // in the order the stop shows them: the opening, the decks, the spotlight
        const steps = [
          "where",
          ...Object.keys(script)
            .filter((s) => s.startsWith("read-"))
            .sort(),
          "spotlight",
        ];
        const told = steps
          .flatMap((s) => clips(script[s]))
          .filter((c) => c.picture);
        for (const c of told) {
          const n = notes[`${stop} ${c.picture}`];
          if (!n?.maker) continue;
          const views = c.view ? [c.view] : (["ai", "plain"] as const);
          // each reader's own view is checked: a note repeats for one who
          // has met the maker, and is missing for one who has not
          const met1 = views.filter((v) => met[v].has(n.maker!));
          if (n.note && met1.length)
            wrong.push(`${stop} ${c.picture}: ${n.maker} again (${met1})`);
          if (!n.note && met1.length < views.length)
            wrong.push(`${stop} ${c.picture}: ${n.maker} unmet`);
          for (const v of views) met[v].add(n.maker);
        }
      }
      // Two parts both views hear repeat a maker for the plain-view reader
      // (the AI-art-on reader meets them there first). A shorter second
      // introduction needs new writing and voicing: its own item
      // (slide-art-narration-short-intros), so they are held here, not hidden.
      expect(wrong).toEqual([
        "coming-home /art/ideas/ezra/dore-cyrus-vessels.webp: Gustave Doré again (plain)",
        "the-door-opens /art/ideas/acts/bruegel-conversion-of-paul.webp: Pieter Bruegel the Elder again (plain)",
      ]);
    });

    it("backs every claim outside scripture with a source", () => {
      const bare = Object.entries(notes).flatMap(([key, n]) =>
        n.claims
          .filter((c) => c.certainty !== "scripture" && !c.sources?.length)
          .map((c) => `${key}: ${c.text}`),
      );
      expect(bare).toEqual([]);
    });
  },
);
