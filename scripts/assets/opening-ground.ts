/**
 * The used canvas the opening scenes are painted on (Rob, 2026-12-07): a
 * rough patch with a scraped, brushed edge, a faint weave and the ghosts of
 * old paint. When a scene is scraped away this is what shows, and the next
 * scene is painted onto it.
 *
 * Writes public/art/scenes/opening-ground.webp. Its colour is a near-white
 * texture meant to be multiplied over the theme's ground colour; its alpha is
 * the patch's shape (see `.opening-ground` in globals.css). Made in code, so
 * it costs nothing to remake.
 * Usage: npm run art:ground
 */
import path from "node:path";
import sharp from "sharp";

const W = 1440;
const H = 820;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Smooth value noise on a grid of `cell` pixels, stretched by sx and sy. */
function noise(seed: number, cell: number, sx = 1, sy = 1) {
  const rand = rng(seed);
  const gw = Math.ceil(W / (cell * sx)) + 2;
  const gh = Math.ceil(H / (cell * sy)) + 2;
  const g = Float32Array.from({ length: gw * gh }, rand);
  const fade = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const fx = x / (cell * sx);
    const fy = y / (cell * sy);
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fade(fx - ix);
    const ty = fade(fy - iy);
    const at = (i: number, j: number) => g[(j % gh) * gw + (i % gw)];
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * tx;
    const bot = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * tx;
    return top + (bot - top) * ty;
  };
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// the edge: wobbles slowly, frays in long horizontal streaks like a brush
const edgeSlow = noise(1, 160);
const edgeStreak = noise(2, 9, 14, 1);
const edgeGrain = noise(3, 3, 3, 1);
// old paint: broad slanted smears in a few muted colours, and scrape marks
const smears = [
  { n: noise(11, 70, 4, 1), rgb: [0.83, 0.74, 0.58], k: 0.32 }, // ochre
  { n: noise(12, 90, 5, 1), rgb: [0.7, 0.62, 0.55], k: 0.22 }, // umber
  { n: noise(13, 80, 4, 1), rgb: [0.72, 0.76, 0.78], k: 0.18 }, // grey-blue
  { n: noise(14, 60, 3, 1), rgb: [0.74, 0.79, 0.66], k: 0.15 }, // olive
];
const scrape = noise(21, 6, 30, 1);
const mottle = noise(22, 40);

const out = Buffer.alloc(W * H * 4);
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    // distance inside a rectangle, in pixels (positive inside)
    const inside = Math.min(x, W - 1 - x, y * 1.4, (H - 1 - y) * 1.4);
    const rough =
      120 * edgeSlow(x, y) + 55 * edgeStreak(x, y) + 18 * edgeGrain(x, y) - 78;
    const a = smooth(0, 26, inside + rough - 40);

    // a slight slant to the smears, as if brushed across and up
    const sx = x + y * 0.35;
    let r = 1;
    let g = 1;
    let b = 1;
    for (const s of smears) {
      const v = smooth(0.55, 0.85, s.n(sx, y)) * s.k;
      r *= 1 - v * (1 - s.rgb[0]);
      g *= 1 - v * (1 - s.rgb[1]);
      b *= 1 - v * (1 - s.rgb[2]);
    }
    // canvas weave, and fine scrape lines where old paint was taken off
    const weave =
      1 -
      0.035 *
        (0.5 + 0.5 * Math.sin((x * Math.PI) / 2)) *
        (0.5 + 0.5 * Math.sin((y * Math.PI) / 2));
    const lines = 1 - 0.04 * smooth(0.62, 0.8, scrape(sx, y));
    const tone = (0.96 + 0.04 * mottle(x, y)) * weave * lines;
    const i = (y * W + x) * 4;
    out[i] = Math.round(255 * r * tone);
    out[i + 1] = Math.round(255 * g * tone);
    out[i + 2] = Math.round(255 * b * tone);
    out[i + 3] = Math.round(255 * a);
  }

await sharp(out, { raw: { width: W, height: H, channels: 4 } })
  .webp({ quality: 80, alphaQuality: 80 })
  .toFile(path.join(process.cwd(), "public/art/scenes/opening-ground.webp"));
console.log("opening-ground.webp");
