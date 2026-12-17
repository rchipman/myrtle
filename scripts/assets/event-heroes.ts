/**
 * Each world event's hero picture, heading its sheet as a 16:9 crop
 * (elsewhere-sheets; Rob 2026-12-16, round 3: "if we are going to do full
 * width, the image will need to be cropped ... i think crop is safest").
 * The event's own picture in content/world-events.json is a 320px crop made
 * for the round medallion, too small to head a sheet, so this fetches the
 * same file from Wikimedia Commons at up to 1600px wide, keeps its whole
 * frame in public/art/world/large/<id>.webp, and records on the event its
 * size and the crop's focus. A new focus is sharp's attention guess; once
 * checked by eye on the contact sheet (art:event-hero-sheet) it is marked
 * `checked` and kept.
 *
 * Usage: npm run art:event-heroes [-- <event id> ...] [--force]
 * Every event an era or book page shows, unless ids are given. An event
 * whose hero was made from its current picture is skipped unless its file
 * is missing (fetched again, keeping its checked focus) or --force.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import prettier from "prettier";
import { elsewhereShown } from "@/lib/content/elsewhere";
import type { WorldEvent } from "@/lib/content/schema";

const WIDTH = 1600;
/** Commons serves only its standard thumbnail widths without throttling. */
const FETCH_WIDTH = 1920;
const AGENT =
  "myrtle-art-fetch/1.0 (public-domain and CC art for a Bible study app)";

const root = process.cwd();
const eventsPath = path.join(root, "content/world-events.json");
const outDir = path.join(root, "public/art/world/large");
mkdirSync(outDir, { recursive: true });

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));

const file = JSON.parse(readFileSync(eventsPath, "utf8")) as {
  events: WorldEvent[];
};
const ids = only.length > 0 ? only : elsewhereShown().map((e) => e.id);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** "https://commons.wikimedia.org/wiki/File:Treaty_of_Kadesh.jpg" → "File:Treaty_of_Kadesh.jpg" */
function commonsTitle(url: string): string | undefined {
  const m = /commons\.wikimedia\.org\/wiki\/(File:[^?#]+)/.exec(url);
  return m ? decodeURIComponent(m[1]) : undefined;
}

/** A fetch that waits and tries again when Commons asks it to slow down. */
async function politeFetch(url: string | URL): Promise<Response> {
  for (let wait = 5000; ; wait *= 2) {
    const res = await fetch(url, { headers: { "User-Agent": AGENT } });
    if (res.status !== 429 && res.status !== 503) return res;
    if (wait > 80000) return res;
    console.log(`  ${res.status}, waiting ${wait / 1000}s`);
    await sleep(wait);
  }
}

/**
 * The file's largest standard Commons thumbnail up to FETCH_WIDTH. Commons
 * throttles originals hard (429 for minutes) but serves its standard widths
 * freely, so a file narrower than 1920 is taken at 1280 when it can be, and
 * only a narrower one as itself (which may wait on a 429).
 */
async function bigUrl(title: string): Promise<string | undefined> {
  for (const width of [FETCH_WIDTH, 1280]) {
    const info = await imageInfo(title, width);
    if (!info) return undefined;
    if (info.width > width && info.thumburl) return info.thumburl;
    if (width === 1280) return info.url;
  }
}

async function imageInfo(title: string, width: number) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.search = new URLSearchParams({
    action: "query",
    titles: title,
    prop: "imageinfo",
    iiprop: "url|size",
    iiurlwidth: String(width),
    format: "json",
  }).toString();
  const res = await politeFetch(api);
  if (!res.ok) throw new Error(`Commons ${res.status} for ${title}`);
  const json = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        { imageinfo?: { url: string; thumburl?: string; width: number }[] }
      >;
    };
  };
  return Object.values(json.query?.pages ?? {})[0]?.imageinfo?.[0];
}

/**
 * Sharp's attention crop to 16:9, as a focus: how far across and down the
 * picture the crop's window sits, as object-position takes it.
 */
async function guessFocus(
  img: Buffer,
  w: number,
  h: number,
): Promise<[number, number]> {
  const cw = 320;
  const ch = 180;
  const { info } = await sharp(img)
    .resize(cw, ch, { fit: "cover", position: sharp.strategy.attention })
    .toBuffer({ resolveWithObject: true });
  const scale = Math.max(cw / w, ch / h);
  const spareX = w * scale - cw;
  const spareY = h * scale - ch;
  const { cropOffsetLeft = 0, cropOffsetTop = 0 } = info as {
    cropOffsetLeft?: number;
    cropOffsetTop?: number;
  };
  const round = (n: number) =>
    Math.min(1, Math.max(0, Math.round(n * 100) / 100));
  return [
    spareX > 1 ? round(Math.abs(cropOffsetLeft) / spareX) : 0.5,
    spareY > 1 ? round(Math.abs(cropOffsetTop) / spareY) : 0.5,
  ];
}

async function save() {
  const options = (await prettier.resolveConfig(eventsPath)) ?? {};
  const text = await prettier.format(JSON.stringify(file), {
    ...options,
    parser: "json",
  });
  writeFileSync(eventsPath, text);
}

let made = 0;
for (const id of ids) {
  const event = file.events.find((e) => e.id === id);
  const image = event?.image;
  if (!event || !image) {
    console.log(`${id}: no picture, skipped`);
    continue;
  }
  // a hero made from the event's current picture is kept with its focus;
  // one made from a picture since replaced is fetched again
  const out = path.join(outDir, `${id}.webp`);
  const kept = event.hero?.from === image.sourceUrl ? event.hero : undefined;
  if (kept && existsSync(out) && !force) continue;
  const title = commonsTitle(image.sourceUrl);
  const url = title && (await bigUrl(title));
  if (!url) {
    console.log(`${id}: not a Commons file (${image.sourceUrl}), skipped`);
    continue;
  }
  const res = await politeFetch(url);
  if (!res.ok) {
    console.log(`${id}: ${res.status} fetching ${url}, skipped`);
    continue;
  }
  const buf = await sharp(Buffer.from(await res.arrayBuffer()))
    .rotate()
    .resize({ width: WIDTH, withoutEnlargement: true })
    .toBuffer();
  const info = await sharp(buf).webp({ quality: 78 }).toFile(out);
  event.hero = {
    src: `/art/world/large/${id}.webp`,
    width: info.width,
    height: info.height,
    from: image.sourceUrl,
    // a lost file fetched again keeps the focus checked on it
    focus: kept?.focus ?? (await guessFocus(buf, info.width, info.height)),
    ...(kept?.checked && { checked: true as const }),
    ...(kept?.fits === false && { fits: false as const }),
  };
  console.log(`${id}: ${info.width}×${info.height}, focus ${event.hero.focus}`);
  made++;
  // save as it goes, so a stopped run keeps what it fetched
  if (made % 10 === 0) await save();
  await sleep(1000);
}
await save();
console.log(`${made} hero picture${made === 1 ? "" : "s"} written.`);
