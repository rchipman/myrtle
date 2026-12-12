/**
 * Picks each book's card-back glass by eye, done by numbers (Rob, 2026-12-10:
 * "based on visual pick the smoked or the light glass"). For every visible
 * book it crops the painting the way the 5:7 card shows it (cover, at its
 * focus), measures the brightness where the diamond sits, and writes
 * content/art/card-back-glass.json: a bright patch gets smoked glass (dark
 * pane, gilt lines), a dark one gets frost (light pane, brown lines).
 *
 *   npm run art:card-glass
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { cardBack } from "@/lib/content/card-back";
import { visibleBooks } from "@/lib/content/site-content";

const OUT = "content/art/card-back-glass.json";
/** Mean luminance (0–1) above which the patch counts as bright. */
const BRIGHT = 0.42;
/** Picks Rob made by eye where the numbers read wrong. */
const BY_EYE: Record<string, "smoke" | "frost"> = {
  /* the sun is hard to see on smoke over Eden's pale sky (Rob, 2026-12-12) */
  genesis: "frost",
};

async function patchLuminance(src: string, focus: [number, number]) {
  const img = sharp(path.join("public", src));
  const { width: w = 0, height: h = 0 } = await img.metadata();
  // the 5:7 window object-cover shows, placed at the focus point
  const cw = Math.min(w, Math.round((h * 5) / 7));
  const ch = Math.min(h, Math.round((w * 7) / 5));
  const left = Math.round((w - cw) * (focus[0] / 100));
  const top = Math.round((h - ch) * (focus[1] / 100));
  // the diamond: centred, 42% down, about a third of the card wide
  const side = Math.round(cw * 0.32);
  const region = {
    left: left + Math.round(cw / 2 - side / 2),
    top: top + Math.round(ch * 0.42 - side / 2),
    width: side,
    height: side,
  };
  const { data } = await sharp(path.join("public", src))
    .extract(region)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  for (let i = 0; i < data.length; i += 3)
    sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  return sum / (data.length / 3) / 255;
}

async function main() {
  const out: Record<string, "smoke" | "frost"> = {};
  for (const b of visibleBooks()) {
    const back = cardBack(b.id);
    if (!back.painting) continue;
    const lum = await patchLuminance(back.painting.src, back.painting.focus);
    out[b.id] = BY_EYE[b.id] ?? (lum > BRIGHT ? "smoke" : "frost");
    console.log(`${b.id.padEnd(16)} ${lum.toFixed(2)} ${out[b.id]}`);
  }
  writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
  console.log(`wrote ${OUT} (${Object.keys(out).length} books)`);
}

main();
