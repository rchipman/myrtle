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
 * SLIDE"): every slide picture on a path has its part, voiced, placed after
 * the words on its card, and each maker's note is said once a path. The
 * Whole Story first; the 8 person and place paths since
 * entity-paths-pictures-described (Rob, 2026-12-25: "this picture didnt get
 * described"). The 9 topic paths join as their gaps are filled (its part 2).
 */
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
  // topic-paths-further-pictures-described, first half
  "christmas",
  "easter-week",
  "how-we-got-the-bible",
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
type Notes = Record<
  string,
  {
    maker: string | null;
    note: boolean;
    claims: { text: string; certainty: string; sources?: string[] }[];
  }
>;
const allNotes = json<Record<string, Notes>>(
  "content/art/slide-art-claims.json",
);
const allFit = json<Record<string, Record<string, { src: string }[]>>>(
  "content/art/slide-fit.json",
);

/** The road's stops, each side stop after the stop it leaves from. */
function stops(path: string) {
  const p = visiblePath(path)!;
  return p.sessions.flatMap((s) => [
    s.id,
    ...p.sideStops.filter((x) => x.after === s.id).map((x) => x.id),
  ]);
}

const clips = (parts: NarrationPart[] = []) =>
  parts.filter(
    (p): p is Extract<NarrationPart, { kind: "clip" }> => p.kind === "clip",
  );

describe.each(DESCRIBED_PATHS)(
  "%s: the slide pictures are narrated",
  { timeout: 60_000 },
  (PATH) => {
    const narration = json<{
      stops: Record<string, { art?: Record<string, string> }>;
    }>(`content/paths/narration/${PATH}.json`);
    const manifest = json<Record<string, unknown>>(
      `data/audio/narration/${PATH}.json`,
    );
    const notes = allNotes[PATH] ?? {};
    const fit = allFit[PATH] ?? {};
    const all = stops(PATH).map((stop) => {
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
          // no medallion has a part (narration-medallion-lines-fix)
          if (MEDALLION.test(p.src)) continue;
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

    it("tells each picture after its own slide, before the next one's words", () => {
      // picture-told-after-its-own-slide: slide 1, its picture, slide 2, its
      // picture, for every idea; none falls back to its pictures all at the end
      const wrong: string[] = [];
      for (const { stop, found, script } of all)
        found.session.ideaViews.forEach((k, i) => {
          const said = clips(script[`read-${i + 1}`]);
          const idea = said.filter((c) => c.at === "idea");
          if (!idea.length) return;
          const where = `${stop} ${k.id}`;
          // the slides read so far, as each picture on one of them is told
          let read = -1;
          let from = 0;
          for (const c of said) {
            if (c.at === "idea") {
              const [first, last] = c.cards ?? [0, k.body.length - 1];
              if (first !== read + 1 || (c.start ?? 0) !== from)
                wrong.push(`${where}: a slide skipped or read twice`);
              read = last;
              from = c.end ?? c.ms;
              // cut between words, never in one
              if (c.words?.some((w) => w[2] < from && w[3] > from))
                wrong.push(`${where}: cut inside a word at ${from}`);
            } else if (
              c.picture &&
              c.card !== undefined &&
              c.card < k.body.length &&
              c.card !== read
            )
              wrong.push(`${where}: ${c.picture} told after slide ${read}`);
          }
          if (read !== k.body.length - 1 || from !== idea[0].ms)
            wrong.push(`${where}: not read to its end`);
        });
      expect(wrong).toEqual([]);
    });

    it("never describes a medallion, faceless or stand-in", () => {
      const played: string[] = [];
      const kept: string[] = [];
      for (const { stop, script } of all)
        for (const parts of Object.values(script))
          for (const c of clips(parts))
            if (c.picture && MEDALLION.test(c.picture))
              played.push(`${stop} ${c.picture}`);
      for (const [stop, v] of Object.entries(narration.stops))
        for (const [src, text] of Object.entries(v.art ?? {})) {
          if (MEDALLION.test(src)) kept.push(`${stop} ${src}`);
          if (/faceless medallion/i.test(text))
            kept.push(`${stop} ${src} says it`);
        }
      expect(played).toEqual([]);
      expect(kept).toEqual([]);
    });

    it.runIf(PATH === "whole-story")(
      "tells a picture after the words on its card",
      () => {
        const { script } = all.find((s) => s.stop === "in-the-beginning")!;
        const read = clips(script["read-1"]).map((c) =>
          c.picture
            ? `picture ${c.picture.split("/").pop()}`
            : c.src.split("/").pop(),
        );
        // the idea's medallion is not told (narration-medallion-lines-fix):
        // what follows the words is the second card's own picture
        // (path-slide-pictures-genesis); a reading's is told after its verses
        const idea = read.findIndex((x) => x?.startsWith("_idea--"));
        expect(read[idea + 1]).toBe(
          "picture haggadah-adam-names-the-animals.webp",
        );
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
      },
    );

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

    it.skipIf(NOTES_UNKNOWN.includes(PATH))(
      "says the note on each maker once a path, where the path first meets them",
      () => {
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
            // a swap's own part is the same picture, told to the reader who
            // hides artworks with nudity: it stands in for the original's
            if (c.modest) continue;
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
        expect(wrong).toEqual(
          PATH !== "whole-story"
            ? []
            : [
                "at-sinai /art/chapters/ps-106.webp: Gustave Doré again (plain)",
                "the-door-opens /art/ideas/acts/bruegel-conversion-of-paul.webp: Pieter Bruegel the Elder again (plain)",
              ],
        );
      },
    );

    it.runIf(PATH === "whole-story")(
      "tells an opening's crop in its own words to a reader who hides nudity",
      () => {
        for (const stop of [
          "wisdom-and-a-temple",
          "exiles-in-babylon",
          "word-became-flesh",
        ]) {
          const { found, script } = all.find((s) => s.stop === stop)!;
          const { picture } = found.session;
          const of = (modest: boolean) =>
            clips(script.where).filter(
              (c) => c.view === "plain" && c.modest === modest,
            );
          expect(
            of(false).map((c) => c.picture),
            stop,
          ).toEqual([picture!.src]);
          expect(
            of(true).map((c) => c.picture),
            stop,
          ).toEqual([picture!.swap!.src]);
          expect(of(true)[0].text, stop).not.toBe(of(false)[0].text);
          // and never a second time on the spotlight
          expect(
            clips(script.spotlight).some((c) => c.picture?.includes("-swap")),
            stop,
          ).toBe(false);
        }
      },
    );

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
