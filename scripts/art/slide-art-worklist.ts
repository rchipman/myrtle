/**
 * The Whole Story's slide pictures in the order the narrator tells them
 * (slide-art-narration): stop by stop along the road (side stops after the
 * stop they leave from), each stop's opening, then its decks card by card,
 * then its spotlight. Each with its credit and alt (from
 * scripts/art/path-slide-pictures.mjs's JSON), its fit line
 * (content/art/slide-fit.json), the slide's words, whether its maker was met
 * earlier on the path, and whether the stop has told it already.
 *
 *   npx tsx --conditions=react-server scripts/art/slide-art-worklist.ts <pictures.json> <out.json>
 */
import { readFileSync, writeFileSync } from "node:fs";
import { findSession, visiblePath } from "../../src/lib/content/paths";
import { scriptFor } from "../../src/lib/content/path-scripts";
import { slidePictures } from "../../src/lib/content/slide-pictures";

const [inFile, outFile] = process.argv.slice(2);
if (!inFile || !outFile)
  throw new Error("usage: slide-art-worklist.ts <pictures.json> <out.json>");
const PATH = "whole-story";
type Seen = {
  stop: string;
  step: string;
  src: string;
  alt: string;
  credit: string;
  text: string;
  slide: string;
};
const seen = JSON.parse(readFileSync(inFile, "utf8")) as Seen[];
const fit = JSON.parse(readFileSync("content/art/slide-fit.json", "utf8"))[
  PATH
] as Record<string, { src: string; fit: string }[]>;

/** Who made it, from the credit's first part: "James Tissot, The…" */
export const makerOf = (credit: string) =>
  credit
    ? credit
        .split(/,|\. /)[0]
        .replace(/^(Attributed to|After|Workshop of)\s+/i, "")
        .replace(/\s+and workshop$/i, "")
        .trim()
    : "Myrtle";

const path = visiblePath(PATH)!;
const order = path.sessions.flatMap((s) => [
  s.id,
  ...(path.sideStops ?? []).filter((x) => x.after === s.id).map((x) => x.id),
]);
/** Where each maker was first met, by the readers who heard it: the
 * opening's sketch is told with AI art on, its painting with it off, so a
 * maker met only in one view is still unmet for a part both views hear. */
const met = { ai: new Map<string, string>(), plain: new Map<string, string>() };
const metAt = (maker: string, view?: string) =>
  view === "ai"
    ? met.ai.get(maker)
    : view === "plain"
      ? met.plain.get(maker)
      : met.ai.has(maker) && met.plain.has(maker)
        ? met.ai.get(maker)
        : undefined;
const makers = new Set<string>();
const pictures = new Map<string, string>();
const out: unknown[] = [];
for (const stop of order) {
  const found = findSession(stop)!;
  const pics: Array<{ step: string; src: string; view?: string }> = [
    ...slidePictures(found.session, scriptFor(found)),
    ...(fit[`${stop}/spotlight`] ?? []).map((f) => ({
      step: "spotlight",
      src: f.src,
    })),
  ];
  const told = new Set<string>();
  for (const p of pics) {
    if (told.has(p.src)) continue;
    told.add(p.src);
    const at =
      seen.find((x) => x.stop === stop && x.src === p.src) ??
      seen.find((x) => x.src === p.src);
    const fits = Object.entries(fit)
      .filter(([k]) => k.startsWith(`${stop}/`))
      .flatMap(([, v]) => v)
      .filter((f) => f.src === p.src)
      .map((f) => f.fit);
    const credit = at?.credit ?? "";
    const maker = makerOf(credit);
    out.push({
      stop,
      stopTitle: found.session.title,
      step: p.step,
      ...(p.view && {
        view:
          p.view === "ai" ? "shown with AI art on" : "shown with AI art off",
      }),
      src: p.src,
      own: !credit,
      credit,
      alt: at?.alt ?? "",
      fit: [...new Set(fits)].join(" / "),
      maker,
      makerMetAt: metAt(maker, p.view) ?? null,
      pictureToldAt: pictures.get(p.src) ?? null,
      slide:
        p.step === "where"
          ? found.session.recap
          : (seen.find((x) => x.stop === stop && x.src === p.src)?.text ?? ""),
    });
    if (credit) {
      makers.add(maker);
      for (const v of ["ai", "plain"] as const)
        if ((!p.view || p.view === v) && !met[v].has(maker))
          met[v].set(maker, stop);
    }
    if (!pictures.has(p.src)) pictures.set(p.src, stop);
  }
}
writeFileSync(outFile, JSON.stringify(out, null, 2) + "\n");
console.log(`${out.length} picture parts, ${makers.size} makers`);
