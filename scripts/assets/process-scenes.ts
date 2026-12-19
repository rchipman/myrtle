/**
 * Turns each approved hero scene into a web image whose brushed edges fade into
 * the page in every theme (the medallion's rectangular sibling).
 *
 * The painted scenes sit on a cream canvas. Near the edges we "un-mix" that
 * cream (colour-to-alpha), so the brush strokes keep their shape but become
 * transparent instead of cream; the middle of the painting stays fully opaque.
 * Output: public/art/scenes/{id}.webp (full size, with alpha). next/image then
 * serves AVIF/WebP at responsive sizes.
 *
 * Also {id}-band.webp: the 3:1 strip the band variant shows, cropped around the
 * scene's focus as object-position would. The crop cuts through the middle of
 * the painting, so its top and bottom take the painting's own brushed top and
 * bottom edges (the alpha of those rows), and the strip ends in painted
 * strokes instead of a CSS feather (Rob, 2026-12-07).
 * Usage: npm run art:scenes
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { artPath } from "../art/art-root.mjs";
import { SceneManifest } from "../../src/lib/content/schema";

/** Fraction of width/height, from each edge, in which the canvas may be un-mixed. */
const BAND = { x: 0.13, y: 0.17 };
/** Colour distance (0–1) treated as paper texture rather than paint. */
const NOISE = [0.09, 0.26] as const;

const root = process.cwd();
const manifest = SceneManifest.parse(
  JSON.parse(readFileSync(path.join(root, "content/art/scenes.json"), "utf8")),
);
const outDir = path.join(root, "public/art/scenes");
mkdirSync(outDir, { recursive: true });

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Median colour of the outermost 4px frame: the canvas colour of this image. */
function canvasColour(data: Buffer, w: number, h: number) {
  const ch: number[][] = [[], [], []];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (x > 3 && x < w - 4 && y > 3 && y < h - 4) continue;
      const i = (y * w + x) * 3;
      for (let c = 0; c < 3; c++) ch[c].push(data[i + c]);
    }
  return ch.map((v) => v.sort((a, b) => a - b)[v.length >> 1]);
}

for (const s of manifest.scenes) {
  if (s.review !== "approved") continue;
  const { data, info } = await sharp(artPath(s.source))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const bg = canvasColour(data, w, h);
  // Pass 1: colour-to-alpha against the canvas, as an 8-bit map.
  const raw = Buffer.alloc(w * h);
  for (let p = 0; p < w * h; p++) {
    let a = 0;
    for (let c = 0; c < 3; c++) {
      const v = data[p * 3 + c];
      const d =
        v > bg[c]
          ? (v - bg[c]) / (255 - bg[c] || 1)
          : (bg[c] - v) / (bg[c] || 1);
      a = Math.max(a, d);
    }
    raw[p] = Math.round(smooth(NOISE[0], NOISE[1], a) * 255);
  }
  // Pass 2: a median filter removes isolated paper-texture specks.
  const clean = await sharp(raw, { raw: { width: w, height: h, channels: 1 } })
    .median(7)
    .extractChannel(0)
    .raw()
    .toBuffer();
  // Pass 3: keep the middle opaque, taper the outermost strokes, un-mix colour.
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      // 0 at the image edge, 1 at the inner edge of the band.
      const depth = Math.min(
        Math.min(x, w - 1 - x) / (w * BAND.x),
        Math.min(y, h - 1 - y) / (h * BAND.y),
      );
      let a = (clean[p] / 255) * smooth(0, 0.45, depth);
      a = Math.max(a, smooth(0.72, 1.2, depth));
      for (let c = 0; c < 3; c++) {
        const v = data[p * 3 + c];
        out[p * 4 + c] =
          a > 0.02
            ? Math.round(Math.min(255, Math.max(0, (v - (1 - a) * bg[c]) / a)))
            : bg[c];
      }
      out[p * 4 + 3] = Math.round(a * 255);
    }
  await sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(path.join(outDir, `${s.id}.webp`));
  // The band: the strip object-cover would show, with the brushed edges.
  const bh = Math.round(w / 3);
  const top = Math.round((h - bh) * s.focus[1]);
  const edge = Math.round(h * BAND.y);
  const band = Buffer.alloc(w * bh * 4);
  for (let y = 0; y < bh; y++) {
    // the row of the full painting whose brushed alpha this row borrows
    const ey = y < edge ? y : y >= bh - edge ? h - (bh - y) : -1;
    for (let x = 0; x < w; x++) {
      const b = (y * w + x) * 4;
      const f = ((top + y) * w + x) * 4;
      out.copy(band, b, f, f + 4);
      if (ey >= 0) {
        const e = out[(ey * w + x) * 4 + 3] / 255;
        band[b + 3] = Math.round(band[b + 3] * e);
      }
    }
  }
  await sharp(band, { raw: { width: w, height: bh, channels: 4 } })
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(path.join(outDir, `${s.id}-band.webp`));
  console.log(`processed ${s.id} (${w}×${h}, canvas ${bg.join(",")})`);
}
