#!/usr/bin/env node
// Cut a drawing out of the flat green it was drawn on (beyond-room-sample): the
// green goes clear, the edge keeps its softness and loses its green tint, and
// the picture is trimmed to what is left. For prompts in roomCutoutStyle.
// Usage: node scripts/art/cut-out.mjs <in.png> <out.webp> [longest side, default 1000]
import sharp from "sharp";

const [input, output, longest = "1000"] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage: cut-out.mjs <in.png> <out.webp> [longest side]");
  process.exit(1);
}

const { data, info } = await sharp(input)
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const green = (i) => data[i + 1] - Math.max(data[i], data[i + 2]);

// The green as it was really drawn: the middle value of the greenest edge pixels.
const edge = [];
for (let x = 0; x < w; x++) edge.push(x * 3, ((h - 1) * w + x) * 3);
for (let y = 0; y < h; y++) edge.push(y * w * 3, (y * w + w - 1) * 3);
const flat = edge.filter((i) => green(i) > 50);
if (flat.length < edge.length / 4)
  throw new Error(`${input}: its edges aren't flat green`);
const ground = [0, 1, 2].map(
  (c) => flat.map((i) => data[i + c]).sort((a, b) => a - b)[flat.length >> 1],
);
const full = ground[1] - Math.max(ground[0], ground[2]);

// Below LOW of the ground's greenness is the drawing, above HIGH is ground.
const [LOW, HIGH] = [0.12, 0.8];
const out = Buffer.alloc(w * h * 4);
for (let p = 0; p < w * h; p++) {
  const i = p * 3;
  const t = Math.min(1, Math.max(0, (green(i) / full - LOW) / (HIGH - LOW)));
  const a = 1 - t;
  if (a < 0.04) continue;
  // Take the ground's share of the colour back out, then any green left over.
  const [r, g, b] = [0, 1, 2].map((c) =>
    Math.min(255, Math.max(0, (data[i + c] - t * ground[c]) / a)),
  );
  // A soft edge can lose too much green and turn pink: hold it to the middle.
  const low = t > 0 ? (r + b) / 2 : 0;
  const mid = Math.max(low, Math.min(g, Math.max(r, b)));
  out.set([r, mid, b, a * 255].map(Math.round), p * 4);
}

// Trim to what can be seen, by hand: sharp's trim reads colour, not clearness.
let [x0, y0, x1, y1] = [w, h, 0, 0];
for (let p = 0; p < w * h; p++)
  if (out[p * 4 + 3] > 40) {
    const [x, y] = [p % w, Math.floor(p / w)];
    [x0, y0, x1, y1] = [
      Math.min(x0, x),
      Math.min(y0, y),
      Math.max(x1, x),
      Math.max(y1, y),
    ];
  }
const size = Number(longest);
const made = await sharp(out, { raw: { width: w, height: h, channels: 4 } })
  .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
  .resize({
    width: size,
    height: size,
    fit: "inside",
    withoutEnlargement: true,
  })
  .webp({ quality: 82, alphaQuality: 90 })
  .toFile(output);
console.log(
  `${output} ${made.width}x${made.height} ${Math.round(made.size / 1024)} KB, ground ${ground}`,
);
