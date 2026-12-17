/**
 * Contact sheets of the world events' hero crops (elsewhere-sheets, round 3):
 * each event's large picture cut to 16:9 at its focus, as its sheet shows
 * it, numbered and named, 30 to a page, so every crop can be checked by eye.
 * With --whole, each tile shows the whole picture with the crop outlined
 * instead, to place a focus.
 *
 * Usage: npm run art:event-hero-sheet -- <out dir> [--whole] [<event id> ...]
 * Writes <out dir>/heroes-1.jpg, heroes-2.jpg, ...
 */
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { WorldEvent } from "@/lib/content/schema";

const COLS = 5;
const ROWS = 6;
const W = 400;
const H = 225;
const LABEL = 44;
const GAP = 8;

const args = process.argv.slice(2);
const whole = args.includes("--whole");
const [outDir, ...only] = args.filter((a) => !a.startsWith("--"));
if (!outDir) throw new Error("usage: event-hero-sheet <out dir> [--whole]");
mkdirSync(outDir, { recursive: true });

const root = process.cwd();
const events = (
  JSON.parse(
    readFileSync(path.join(root, "content/world-events.json"), "utf8"),
  ) as { events: WorldEvent[] }
).events.filter(
  (e) =>
    e.hero &&
    e.hero.from === e.image?.sourceUrl &&
    (only.length === 0 || only.includes(e.id)),
);

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** One tile: the crop (or the whole picture, the crop outlined) and its label. */
async function tile(e: WorldEvent, n: number): Promise<Buffer> {
  const hero = e.hero!;
  const file = path.join(root, "public", hero.src);
  let pic: Buffer;
  if (!whole) {
    const [fx, fy] = hero.focus;
    const scale = Math.max(W / hero.width, H / hero.height);
    const sw = Math.round(hero.width * scale);
    const sh = Math.round(hero.height * scale);
    pic = await sharp(file)
      .resize(sw, sh)
      .extract({
        left: Math.round((sw - W) * fx),
        top: Math.round((sh - H) * fy),
        width: W,
        height: H,
      })
      .toBuffer();
  } else {
    const fit = Math.min(W / hero.width, H / hero.height);
    const pw = Math.round(hero.width * fit);
    const ph = Math.round(hero.height * fit);
    // the 16:9 window in the fitted picture's pixels
    const cw = Math.min(pw, (ph * 16) / 9);
    const ch = (cw * 9) / 16;
    const [fx, fy] = hero.focus;
    const x = (W - pw) / 2 + (pw - cw) * fx;
    const y = (H - ph) / 2 + (ph - ch) * fy;
    const frame = Buffer.from(
      `<svg width="${W}" height="${H}"><rect x="${x + 1}" y="${y + 1}" width="${cw - 2}" height="${ch - 2}" fill="none" stroke="#ff2d55" stroke-width="3"/></svg>`,
    );
    const inner = await sharp(file).resize(pw, ph).toBuffer();
    pic = await sharp({
      create: { width: W, height: H, channels: 3, background: "#333" },
    })
      .composite([
        { input: inner, left: (W - pw) >> 1, top: (H - ph) >> 1 },
        { input: frame, left: 0, top: 0 },
      ])
      .png()
      .toBuffer();
  }
  const small =
    hero.width < 1000 ? " · SMALL" : hero.fits === false ? " · NO FIT" : "";
  const label = Buffer.from(
    `<svg width="${W}" height="${LABEL}"><rect width="100%" height="100%" fill="#fff"/>` +
      `<text x="6" y="18" font-family="Helvetica" font-size="15" font-weight="bold" fill="#111">${n}. ${esc(e.id).slice(0, 40)}</text>` +
      `<text x="6" y="37" font-family="Helvetica" font-size="13" fill="#555">${hero.width}×${hero.height} · focus ${hero.focus.join(", ")}${hero.checked ? " ✓" : ""}${small}</text></svg>`,
  );
  return sharp({
    create: { width: W, height: H + LABEL, channels: 3, background: "#fff" },
  })
    .composite([
      { input: pic, left: 0, top: 0 },
      { input: label, left: 0, top: H },
    ])
    .png()
    .toBuffer();
}

const per = COLS * ROWS;
for (let page = 0; page * per < events.length; page++) {
  const chunk = events.slice(page * per, (page + 1) * per);
  const tiles = await Promise.all(
    chunk.map((e, i) => tile(e, page * per + i + 1)),
  );
  const rows = Math.ceil(chunk.length / COLS);
  const out = path.join(outDir, `heroes-${page + 1}.jpg`);
  await sharp({
    create: {
      width: COLS * W + (COLS + 1) * GAP,
      height: rows * (H + LABEL) + (rows + 1) * GAP,
      channels: 3,
      background: "#ddd",
    },
  })
    .composite(
      tiles.map((input, i) => ({
        input,
        left: GAP + (i % COLS) * (W + GAP),
        top: GAP + Math.floor(i / COLS) * (H + LABEL + GAP),
      })),
    )
    .jpeg({ quality: 80 })
    .toFile(out);
  console.log(out);
}
