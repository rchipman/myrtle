/**
 * Marks each Path stop's sketch as dark where its top runs dark, so the card's
 * top controls, which float over the sketch (globals.css, "Bleeding lead"),
 * turn light there and stay ink elsewhere.
 *
 * It measures the strip the controls cover: the top fifth of the band the
 * card shows (the card's 54rem width, a band at most 25rem tall, cropped on
 * the sketch's focus). A mean lightness under 0.5 writes `"tone": "dark"`
 * after the sketch's focus; a lighter top drops it (light is the default).
 *
 * Run after adding a sketch or moving its focus: npm run art:tones
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const DIR = "content/paths";
const BAND = 25 / 54; // band height over card width, at most
const DARK = 0.5;

const sketch =
  /^(\s*)"src": "(\/art\/paths\/sketch\/[^"]+)",\n\s*"focus": \[([\d.]+), ([\d.]+)\],\n(\s*"tone": "\w+",\n)?/gm;

async function lightness(src: string, fy: number) {
  const img = sharp(join("public", src)).greyscale();
  const { width = 1, height = 1 } = await img.metadata();
  const shown = Math.min(1, (BAND * width) / height); // share of height in the band
  const top = Math.round((1 - shown) * fy * height);
  const tall = Math.max(1, Math.round(0.2 * shown * height));
  const { channels } = await img
    .extract({ left: 0, top, width, height: tall })
    .stats();
  return channels[0].mean / 255;
}

let dark = 0;
for (const name of readdirSync(DIR).filter((f) => f.endsWith(".json"))) {
  const file = join(DIR, name);
  const text = readFileSync(file, "utf8");
  const found = [...text.matchAll(sketch)];
  let out = text;
  for (const m of found.reverse()) {
    const [whole, indent, src, , fy] = m;
    const l = await lightness(src, Number(fy));
    const base = whole.replace(/\s*"tone": "\w+",\n$/, "\n");
    const next = l < DARK ? `${base}${indent}"tone": "dark",\n` : base;
    if (l < DARK) {
      dark++;
      console.log(`${l.toFixed(2)} dark  ${src}`);
    }
    out = out.slice(0, m.index) + next + out.slice(m.index! + whole.length);
  }
  if (out !== text) writeFileSync(file, out);
}
console.log(`${dark} dark sketch tops`);
