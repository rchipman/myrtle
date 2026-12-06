/**
 * Crops each approved portrait, and every stand-in placeholder, into web tokens:
 *   {id}-medallion.webp  (640px) — the painted circle, trimmed inside the brushed edge
 *   {id}-bust.webp       (256px) — face-centred bust for rows, cards and pins
 *   {id}-face.webp       (128px) — the face alone, for tokens of 40px and under,
 *                        where a bust leaves the face too small (places: the bust)
 * The circle itself is applied in CSS (border-radius), so crops stay square.
 * Usage: npm run art:crop
 */
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

type Entry = {
  id: string;
  source: string;
  focus: [number, number];
  review: string;
  kind?: string;
  placeholder?: boolean;
};
type Manifest = {
  defaults: {
    medallion: { cx: number; cy: number; size: number };
    bust: { size: number; dy: number };
    face: { size: number; dy: number };
  };
  portraits: Entry[];
};

const root = process.cwd();
const manifest = JSON.parse(
  readFileSync(path.join(root, "content/art/portraits.json"), "utf8"),
) as Manifest;
const outDir = path.join(root, "public/art/portraits");
mkdirSync(outDir, { recursive: true });

function box(w: number, h: number, cx: number, cy: number, size: number) {
  const side = Math.round(Math.min(w, h) * size);
  const left = Math.max(0, Math.min(w - side, Math.round(w * cx - side / 2)));
  const top = Math.max(0, Math.min(h - side, Math.round(h * cy - side / 2)));
  return { left, top, width: side, height: side };
}

for (const p of manifest.portraits) {
  if (p.review !== "approved" && !p.placeholder) continue;
  const src = path.join(root, p.source);
  const { width = 0, height = 0 } = await sharp(src).metadata();
  const m = manifest.defaults.medallion;
  const b = manifest.defaults.bust;
  await sharp(src)
    .extract(box(width, height, m.cx, m.cy, m.size))
    .resize(640, 640)
    .webp({ quality: 82 })
    .toFile(path.join(outDir, `${p.id}-medallion.webp`));
  await sharp(src)
    .extract(box(width, height, p.focus[0], p.focus[1] + b.dy, b.size))
    .resize(256, 256)
    .webp({ quality: 82 })
    .toFile(path.join(outDir, `${p.id}-bust.webp`));
  const f = p.kind === "person" ? manifest.defaults.face : b;
  await sharp(src)
    .extract(box(width, height, p.focus[0], p.focus[1] + f.dy, f.size))
    .resize(128, 128)
    .webp({ quality: 82 })
    .toFile(path.join(outDir, `${p.id}-face.webp`));
  console.log(`cropped ${p.id}`);
}
