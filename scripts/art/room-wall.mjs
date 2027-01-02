#!/usr/bin/env node
// Make a room's back wall from its drawing (beyond-room-sample): the drawing's
// floor is shallower than the quarter a room needs, so it is drawn out to that;
// and the wall runs on past the second window, by the stretch round the first
// again with a soft join: the two alike are never in view together.
// Usage: node scripts/art/room-wall.mjs <in.png> <out.webp>
import sharp from "sharp";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage: room-wall.mjs <in.png> <out.webp>");
  process.exit(1);
}

// Read off rented-house's drawing, 1584 by 672: where the floor starts, the
// flat wall's left edge, past the second window, and the stretch that is used
// again, from left of the first window to short of the plaster patch.
const [FLOOR, LEFT, JOIN, AGAIN, END] = [568, 64, 1250, 127, 813];
const FADE = 28;
const DEEP = 190;
const TALL = FLOOR + DEEP;

const src = sharp(input).removeAlpha();
const part = (left, top, width, height) =>
  src.clone().extract({ left, top, width, height });

/** A stretch of the wall, its floor drawn out, as raw pixels. */
async function wall(left, width) {
  const up = await part(left, 0, width, FLOOR).toBuffer();
  const floor = await part(left, FLOOR, width, 672 - FLOOR - 4)
    .resize(width, DEEP, { fit: "fill" })
    .toBuffer();
  const whole = await sharp({
    create: { width, height: TALL, channels: 3, background: "#000" },
  })
    .composite([
      { input: up, top: 0, left: 0 },
      { input: floor, top: FLOOR, left: 0 },
    ])
    .png()
    .toBuffer();
  return sharp(whole).removeAlpha().raw().toBuffer();
}

const [wa, wb] = [JOIN + FADE - LEFT, END - AGAIN];
const [a, b] = [await wall(LEFT, wa), await wall(AGAIN, wb)];
const width = wa + wb - FADE;
const out = Buffer.alloc(width * TALL * 3);
for (let y = 0; y < TALL; y++)
  for (let x = 0; x < width; x++) {
    const xb = x - (wa - FADE);
    const t = Math.min(1, Math.max(0, xb / FADE));
    for (let c = 0; c < 3; c++) {
      const from = t < 1 ? a[(y * wa + x) * 3 + c] : 0;
      const to = t > 0 ? b[(y * wb + xb) * 3 + c] : 0;
      out[(y * width + x) * 3 + c] = Math.round(from * (1 - t) + to * t);
    }
  }
const made = await sharp(out, { raw: { width, height: TALL, channels: 3 } })
  .webp({ quality: 80 })
  .toFile(output);
console.log(`${output} ${width}x${TALL} ${Math.round(made.size / 1024)} KB`);
