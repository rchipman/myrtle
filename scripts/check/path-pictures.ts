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
 * Swaps (the pictures shown when a reader hides nudity) count as pictures
 * too, and go on the sheet. Idea pictures are the ones ideaPictures() shows,
 * chapter and book fallbacks included.
 *
 * Usage: tsx --conditions=react-server scripts/check/path-pictures.ts [--sheet out.jpg [--only path/stop,...]]
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { visibleBooks, visibleIdeas } from "../../src/lib/content/site-content";
import { ideaPictures } from "../../src/lib/idea-art";
import { BAND, bandBox, distance } from "./band-crop";

const ROOT = join(import.meta.dirname, "../..");

type Picture = {
  src: string;
  sourceUrl?: string;
  focus?: [number, number];
  /** The stand-in shown when a reader hides artworks with nudity (ArtSwap). */
  swap?: Picture;
};
/** One picture a stop can show: its own, or its swap. */
type Stop = {
  path: string;
  id: string;
  ideas: string[];
  picture: Picture;
  swap?: true;
};
const at = (s: Stop) => `${s.path}/${s.id}`;
const label = (s: Stop) => at(s) + (s.swap ? " (swap)" : "");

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
              ...(s.picture.swap
                ? [
                    {
                      path: path.id,
                      id: s.id,
                      ideas: s.ideas ?? [],
                      picture: s.picture.swap,
                      swap: true as const,
                    },
                  ]
                : []),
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

// Idea pages' pictures as readers see them (ideaPictures: the idea's own,
// else its chapters' or its book's), by key, with the ideas that show each.
const ideaUses = new Map<string, string[]>();
for (const book of visibleBooks())
  for (const idea of visibleIdeas(book.id))
    for (const slot of ideaPictures(book.id, idea.id, idea.whereToRead))
      if (slot.image)
        for (const k of keys(slot.image))
          ideaUses.set(k, [
            ...(ideaUses.get(k) ?? []),
            `${book.id}/${idea.id}`,
          ]);

/** Stop and idea pairs that tell the same story (path-pictures-related.json). */
type Pair = { idea: string; why: string };
const RELATED = read("scripts/check/path-pictures-related.json") as Record<
  string,
  Pair | Pair[] | string
>;
const flagged = new Set<string>(); // "path/stop idea", reported once
/** An idea page whose picture this stop may not share. */
const clashes = (stop: Stop, idea: string) => {
  const pairs = [RELATED[at(stop)] ?? []].flat();
  if (stop.ideas.includes(idea.split("/").pop()!)) return false;
  if (pairs.some((p) => typeof p === "object" && p.idea === idea)) return false;
  if (flagged.has(`${label(stop)} ${idea}`)) return false;
  flagged.add(`${label(stop)} ${idea}`);
  return true;
};

const problems: string[] = [];
const seen = new Map<string, Stop>();
for (const stop of stops) {
  for (const k of new Set(keys(stop.picture))) {
    const first = seen.get(k);
    if (!first) seen.set(k, stop);
    else if (at(first) !== at(stop))
      problems.push(
        `${label(stop)}: same picture as ${label(first)} (${stop.picture.src})`,
      );
    for (const idea of new Set(ideaUses.get(k)))
      if (clashes(stop, idea))
        problems.push(
          `${label(stop)}: same picture as idea ${idea} (${stop.picture.src})`,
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
      at(a.stop) !== at(b.stop) &&
      a.stop.picture.src !== b.stop.picture.src &&
      distance(a.hash, b.hash) <= NEAR
    )
      problems.push(
        `${label(b.stop)}: looks like the picture on ${label(a.stop)} (${b.stop.picture.src})`,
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
            `${label(stop)}: looks like idea ${name}'s ${idea.src} (${stop.picture.src})`,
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
    const name = `${from + i + 1}. ${label(stop)} [${stop.picture.focus ?? "0.5,0.5"}]`;
    const caption = Buffer.from(
      `<svg width="${cellW - 10}" height="${LABEL}"><text x="0" y="16" font-family="Helvetica" font-size="15" fill="#111">${name}</text></svg>`,
    );
    tiles.push({ input: caption, left: x, top: y });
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
  const list = only ? stops.filter((s) => only.includes(at(s))) : stops;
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
console.log(
  `check:path-pictures: ${stops.length} stop pictures (${stops.filter((s) => s.swap).length} of them swaps), no repeats.`,
);
