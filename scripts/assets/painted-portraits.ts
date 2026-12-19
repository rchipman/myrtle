/**
 * The painted medallion as Gemini made it, brushed edge and all, with its
 * cream ground made transparent: {id}-painted.webp (640px, with alpha).
 * Shown as card art on Parchment, where the strokes fade into the page
 * (Rob, 2026-12-07); Ink keeps the masked medallion.
 *
 * The ground becomes alpha by its distance from the cream sampled at the
 * corners, and the colour is taken back out of each half-painted stroke so
 * no cream halo is left. The middle of the circle stays opaque, so a white
 * dove or grey hair inside the painting is never thinned.
 * Usage: npm run art:painted
 */
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { artPath } from "../art/art-root.mjs";

type Entry = {
  id: string;
  source: string;
  review: string;
  placeholder?: boolean;
};

const SIZE = 640;
/** Under this distance from the ground a pixel is ground; over FULL, paint. */
const CLEAR = 8;
const FULL = 48;
/** Fully opaque inside this radius (a fraction of the side). */
const SOLID = 0.4;
const SOLID_EDGE = 0.44;

const root = process.cwd();
const { portraits } = JSON.parse(
  readFileSync(path.join(root, "content/art/portraits.json"), "utf8"),
) as { portraits: Entry[] };
const outDir = path.join(root, "public/art/portraits");
mkdirSync(outDir, { recursive: true });
const only = process.argv.slice(2);

function ground(data: Buffer): [number, number, number] {
  const samples: number[][] = [[], [], []];
  const patch = 16;
  for (const [x0, y0] of [
    [0, 0],
    [SIZE - patch, 0],
    [0, SIZE - patch],
    [SIZE - patch, SIZE - patch],
  ])
    for (let y = y0; y < y0 + patch; y++)
      for (let x = x0; x < x0 + patch; x++)
        for (let c = 0; c < 3; c++)
          samples[c].push(data[(y * SIZE + x) * 3 + c]);
  return samples.map((s) => s.sort((a, b) => a - b)[s.length >> 1]) as [
    number,
    number,
    number,
  ];
}

for (const p of portraits) {
  if (p.review !== "approved" && !p.placeholder) continue;
  if (only.length && !only.includes(p.id)) continue;
  const { data } = await sharp(artPath(p.source))
    .resize(SIZE, SIZE)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const bg = ground(data);
  const out = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x;
      const rgb = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
      const d = Math.max(...rgb.map((v, c) => Math.abs(v - bg[c])));
      let a = Math.min(1, Math.max(0, (d - CLEAR) / (FULL - CLEAR)));
      const r = Math.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2) / SIZE;
      const solid = Math.min(
        1,
        Math.max(0, (SOLID_EDGE - r) / (SOLID_EDGE - SOLID)),
      );
      a = a + (1 - a) * solid;
      for (let c = 0; c < 3; c++) {
        // the stroke's own colour, with the cream it was laid over taken out
        const v = a > 0.02 ? (rgb[c] - bg[c] * (1 - a)) / a : rgb[c];
        out[i * 4 + c] = Math.round(Math.min(255, Math.max(0, v)));
      }
      out[i * 4 + 3] = Math.round(a * 255);
    }
  await sharp(out, { raw: { width: SIZE, height: SIZE, channels: 4 } })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(path.join(outDir, `${p.id}-painted.webp`));
  console.log(`painted ${p.id}`);
}
