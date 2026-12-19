/**
 * Crops each approved portrait, and every stand-in placeholder, into web tokens:
 *   {id}-medallion.webp  (640px) — the painted circle, trimmed inside the brushed edge
 *   {id}-medallion-sm.webp (192px) — the same circle for tokens of 96px and
 *                        under (the site audit: 640px files shown at 56px)
 *   {id}-bust.webp       (256px) — face-centred bust for rows, cards and pins
 *   {id}-face.webp       (128px) — the face alone, for tokens of 40px and under,
 *                        where a bust leaves the face too small (places: the bust)
 * The circle itself is applied in CSS (border-radius), so crops stay square.
 * Usage: npm run art:crop
 */
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { artPath } from "../art/art-root.mjs";

type Entry = {
  id: string;
  source: string;
  focus: [number, number];
  scale?: number;
  review: string;
  kind?: string;
  placeholder?: boolean;
  pose?: boolean;
  likeness?: object;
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

// The medallion keeps the whole painted circle, so it can only lean a little
// toward a subject who sits off-centre before the brushed edge shows.
const LEAN = 0.03;
const lean = (f: number, c: number) =>
  c + Math.max(-LEAN, Math.min(LEAN, f - c));

for (const p of manifest.portraits) {
  // stand-ins, real faces, life stages and speaking poses are cropped while still in
  // review (SHOW_DRAFTS)
  if (
    p.review !== "approved" &&
    !p.placeholder &&
    !p.pose &&
    !p.likeness &&
    !p.id.startsWith("stage-")
  )
    continue;
  const src = artPath(p.source);
  const { width = 0, height = 0 } = await sharp(src).metadata();
  const m = manifest.defaults.medallion;
  const person = p.kind === "person";
  const scale = p.scale ?? 1;
  // A person's crop sits a little below the nose, to frame the head and
  // shoulders; an object or place is cropped around its middle.
  const b = {
    size: manifest.defaults.bust.size * scale,
    dy: person ? manifest.defaults.bust.dy * scale : 0,
  };
  await sharp(src)
    .extract(
      box(width, height, person ? lean(p.focus[0], m.cx) : m.cx, m.cy, m.size),
    )
    .resize(640, 640)
    .webp({ quality: 82 })
    .toFile(path.join(outDir, `${p.id}-medallion.webp`));
  await sharp(path.join(outDir, `${p.id}-medallion.webp`))
    .resize(192, 192)
    .webp({ quality: 80 })
    .toFile(path.join(outDir, `${p.id}-medallion-sm.webp`));
  await sharp(src)
    .extract(box(width, height, p.focus[0], p.focus[1] + b.dy, b.size))
    .resize(256, 256)
    .webp({ quality: 82 })
    .toFile(path.join(outDir, `${p.id}-bust.webp`));
  const f = person
    ? {
        size: manifest.defaults.face.size * scale,
        dy: manifest.defaults.face.dy * scale,
      }
    : b;
  await sharp(src)
    .extract(box(width, height, p.focus[0], p.focus[1] + f.dy, f.size))
    .resize(128, 128)
    .webp({ quality: 82 })
    .toFile(path.join(outDir, `${p.id}-face.webp`));
  console.log(`cropped ${p.id}`);
}
