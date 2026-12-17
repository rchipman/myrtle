/**
 * check:path-pictures (path-stop-pictures-check, 2026-12-16). Every path
 * stop's openly licensed picture shows in a 16:9 band, cropped from its focus
 * the way OutsidePicture crops it (object-position: focus as percentages).
 *
 * 1. Fails when one picture (same src or sourceUrl) is on two path stops, or
 *    on a stop and an idea page (content/art/ideas.json) that isn't one of
 *    that stop's ideas, unless path-pictures-related.json lists the pair as
 *    the same story. Matches by file or source page, then by look (a
 *    difference hash), so a re-saved copy of one painting is caught too.
 * 2. With --sheet <file.jpg>, draws a contact sheet: per stop, the whole
 *    picture with the band outlined, beside the band as a reader sees it, so
 *    a face cut off by the band shows at a glance.
 *
 * Usage: tsx scripts/check/path-pictures.ts [--sheet out.jpg [--only path/stop,...]]
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { BAND, bandBox, distance } from "./band-crop";

const ROOT = join(import.meta.dirname, "../..");

type Picture = {
  src: string;
  sourceUrl?: string;
  focus?: [number, number];
};
type Stop = { path: string; id: string; ideas: string[]; picture: Picture };

const read = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));

const stops: Stop[] = readdirSync(join(ROOT, "content/paths"))
  .filter((f) => f.endsWith(".json"))
  .sort()
  .flatMap((f) => {
    const path = read(`content/paths/${f}`);
    return (path.sessions ?? []).flatMap(
      (s: { id: string; ideas?: string[]; picture?: Picture }) =>
        s.picture
          ? [
              {
                path: path.id,
                id: s.id,
                ideas: s.ideas ?? [],
                picture: s.picture,
              },
            ]
          : [],
    );
  });

/** Normalise a Commons address so %3A and : count as the same file. */
const norm = (url: string) => {
  try {
    return decodeURIComponent(url).replace(/ /g, "_").toLowerCase();
  } catch {
    return url.toLowerCase();
  }
};
const keys = (p: { src: string; sourceUrl?: string }) =>
  [p.src, p.sourceUrl && norm(p.sourceUrl)].filter(Boolean) as string[];

// Idea pages' pictures, by key, with the idea that shows each.
const ideaArt = read("content/art/ideas.json").ideas as Record<
  string,
  { image?: { src: string; sourceUrl?: string } }[]
>;
const ideaUses = new Map<string, string[]>();
for (const [idea, pages] of Object.entries(ideaArt))
  for (const page of pages)
    if (page.image)
      for (const k of keys(page.image))
        ideaUses.set(k, [...(ideaUses.get(k) ?? []), idea]);

/** Stop and idea pairs that tell the same story (path-pictures-related.json). */
const RELATED = read("scripts/check/path-pictures-related.json") as Record<
  string,
  { idea: string; why: string } | string
>;
const flagged = new Set<string>(); // "path/stop idea", reported once
/** An idea page whose picture this stop may not share. */
const clashes = (stop: Stop, idea: string) => {
  const at = `${stop.path}/${stop.id}`;
  const pair = RELATED[at];
  if (stop.ideas.includes(idea.split("/").pop()!)) return false;
  if (typeof pair === "object" && pair.idea === idea) return false;
  if (flagged.has(`${at} ${idea}`)) return false;
  flagged.add(`${at} ${idea}`);
  return true;
};

const problems: string[] = [];
const seen = new Map<string, Stop>();
for (const stop of stops) {
  const at = `${stop.path}/${stop.id}`;
  for (const k of new Set(keys(stop.picture))) {
    const first = seen.get(k);
    if (first && first !== stop)
      problems.push(
        `${at}: same picture as ${first.path}/${first.id} (${stop.picture.src})`,
      );
    else seen.set(k, stop);
    for (const idea of new Set(ideaUses.get(k)))
      if (clashes(stop, idea))
        problems.push(
          `${at}: same picture as idea ${idea} (${stop.picture.src})`,
        );
  }
}
/** A difference hash: the same painting saved twice (another crop, size or
 * file) hashes within a few bits. */
async function dhash(file: string) {
  const px = await sharp(file)
    .greyscale()
    .resize(9, 8, { fit: "fill" })
    .raw()
    .toBuffer();
  let bits = "";
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++)
      bits += px[y * 9 + x] > px[y * 9 + x + 1] ? "1" : "0";
  return bits;
}
const NEAR = 5;
const fileOf = (src: string) => join(ROOT, "public", src);

// The same painting under another file name: stops against stops, then
// against idea pictures.
const stopHashes = await Promise.all(
  stops.map(async (s) => ({
    stop: s,
    hash: await dhash(fileOf(s.picture.src)),
  })),
);
for (const [i, a] of stopHashes.entries())
  for (const b of stopHashes.slice(i + 1))
    if (
      a.stop.picture.src !== b.stop.picture.src &&
      distance(a.hash, b.hash) <= NEAR
    )
      problems.push(
        `${b.stop.path}/${b.stop.id}: looks like the picture on ${a.stop.path}/${a.stop.id} (${b.stop.picture.src})`,
      );
const stopSrcs = new Set(stops.map((s) => s.picture.src));
const ideaFiles = [...ideaUses.keys()].filter(
  (k) => k.startsWith("/") && !stopSrcs.has(k),
);
const ideaHashes = await Promise.all(
  ideaFiles.map(async (src) => ({
    src,
    hash: await dhash(fileOf(src)).catch(() => undefined),
  })),
);
for (const { stop, hash } of stopHashes)
  for (const idea of ideaHashes)
    if (idea.hash !== undefined && distance(hash, idea.hash) <= NEAR)
      for (const name of ideaUses.get(idea.src)!)
        if (clashes(stop, name))
          problems.push(
            `${stop.path}/${stop.id}: looks like idea ${name}'s ${idea.src} (${stop.picture.src})`,
          );

const unique = [...new Set(problems)];

/** One contact sheet page: per stop, the whole picture with the band
 * outlined in red, then the band as a reader sees it. */
async function sheetPage(page: Stop[], from: number, out: string) {
  const TH = 200; // row height
  const BW = Math.round(TH * BAND);
  const WW = Math.round(TH * 1.6); // room for the whole picture
  const COLS = 2;
  const LABEL = 22;
  const tiles: { input: Buffer; left: number; top: number }[] = [];
  const cellW = WW + BW + 30;
  const cellH = TH + LABEL + 14;
  for (const [i, stop] of page.entries()) {
    const file = fileOf(stop.picture.src);
    const { width: w = 1, height: h = 1 } = await sharp(file).metadata();
    const box = bandBox(w, h, stop.picture.focus);
    const scale = Math.min(TH / h, WW / w);
    const tw = Math.round(w * scale);
    const th = Math.round(h * scale);
    const outline = Buffer.from(
      `<svg width="${tw}" height="${th}"><rect x="${box.left * scale + 1}" y="${box.top * scale + 1}" width="${box.width * scale - 2}" height="${box.height * scale - 2}" fill="none" stroke="#ff2d55" stroke-width="3"/></svg>`,
    );
    const whole = await sharp(file)
      .resize(tw, th)
      .composite([{ input: outline }])
      .png()
      .toBuffer();
    const band = await sharp(file).extract(box).resize(BW, TH).png().toBuffer();
    const x = (i % COLS) * cellW + 10;
    const y = Math.floor(i / COLS) * cellH + 10;
    const name = `${from + i + 1}. ${stop.path}/${stop.id} [${stop.picture.focus ?? "0.5,0.5"}]`;
    const label = Buffer.from(
      `<svg width="${cellW - 10}" height="${LABEL}"><text x="0" y="16" font-family="Helvetica" font-size="15" fill="#111">${name}</text></svg>`,
    );
    tiles.push({ input: label, left: x, top: y });
    tiles.push({ input: whole, left: x, top: y + LABEL });
    tiles.push({ input: band, left: x + WW + 10, top: y + LABEL });
  }
  await sharp({
    create: {
      width: cellW * COLS + 10,
      height: Math.ceil(page.length / COLS) * cellH + 20,
      channels: 3,
      background: "#f4f1ea",
    },
  })
    .composite(tiles)
    .jpeg({ quality: 75 })
    .toFile(out);
}

/** The contact sheet, 12 stops a page: out-1.jpg, out-2.jpg, ... With
 * `only`, just those stops (path/stop), to look again after a focus moves. */
async function sheet(out: string, only?: string[]) {
  const PER = 12;
  const list = only
    ? stops.filter((s) => only.includes(`${s.path}/${s.id}`))
    : stops;
  const base = out.replace(/\.jpe?g$/, "");
  for (let from = 0; from < list.length; from += PER)
    await sheetPage(
      list.slice(from, from + PER),
      from,
      `${base}-${from / PER + 1}.jpg`,
    );
  console.log(
    `Contact sheet of ${list.length} stops: ${base}-1.jpg to -${Math.ceil(list.length / PER)}.jpg`,
  );
}

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const out = arg("--sheet");
if (out) await sheet(out, arg("--only")?.split(","));

if (unique.length) {
  console.error(
    `check:path-pictures: ${unique.length} repeated picture(s)\n  ${unique.join("\n  ")}`,
  );
  process.exit(1);
}
console.log(`check:path-pictures: ${stops.length} stop pictures, no repeats.`);
