/**
 * Each world event sheet's hero picture (elsewhere-sheets, Rob 2026-12-16:
 * "lets move the big image to the top instead of a medallion"). The event's
 * own picture in content/world-events.json is a 320px crop made for the
 * round medallion, too small to head a sheet, so this fetches the same file
 * from Wikimedia Commons at up to 1600px wide, keeps its whole frame, and
 * writes public/art/world/large/<id>.webp. Its size goes into the sheet's
 * `hero` (content/event-sheets/<id>.json), which tells the page whether to
 * run it as a wide band or set it whole on a mat.
 *
 * Usage: npm run art:event-heroes [-- <event id> ...] [--force]
 * Only sheets without a hero are fetched unless --force or ids are given.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const WIDTH = 1600;
const AGENT =
  "myrtle-art-fetch/1.0 (public-domain and CC art for a Bible study app)";

const root = process.cwd();
const sheetDir = path.join(root, "content/event-sheets");
const outDir = path.join(root, "public/art/world/large");
mkdirSync(outDir, { recursive: true });

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));

type Img = { src: string; sourceUrl: string };
const events = new Map(
  (
    JSON.parse(
      readFileSync(path.join(root, "content/world-events.json"), "utf8"),
    ) as { events: { id: string; image?: Img }[] }
  ).events.map((e) => [e.id, e]),
);

/** "https://commons.wikimedia.org/wiki/File:Treaty_of_Kadesh.jpg" → "File:Treaty_of_Kadesh.jpg" */
function commonsTitle(url: string): string | undefined {
  const m = /commons\.wikimedia\.org\/wiki\/(File:[^?#]+)/.exec(url);
  return m ? decodeURIComponent(m[1]) : undefined;
}

async function bigUrl(title: string): Promise<string | undefined> {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.search = new URLSearchParams({
    action: "query",
    titles: title,
    prop: "imageinfo",
    iiprop: "url|size",
    iiurlwidth: String(WIDTH),
    format: "json",
  }).toString();
  const res = await fetch(api, { headers: { "User-Agent": AGENT } });
  if (!res.ok) throw new Error(`Commons ${res.status} for ${title}`);
  const json = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        { imageinfo?: { url: string; thumburl?: string; width: number }[] }
      >;
    };
  };
  const info = Object.values(json.query?.pages ?? {})[0]?.imageinfo?.[0];
  if (!info) return undefined;
  // a file narrower than WIDTH comes back as itself
  return info.width <= WIDTH ? info.url : (info.thumburl ?? info.url);
}

const files = readdirSync(sheetDir).filter((f) => f.endsWith(".json"));
let made = 0;
for (const file of files) {
  const id = file.replace(/\.json$/, "");
  if (only.length > 0 && !only.includes(id)) continue;
  const sheetPath = path.join(sheetDir, file);
  const sheet = JSON.parse(readFileSync(sheetPath, "utf8")) as {
    hero?: { from?: string };
  };
  const image = events.get(id)?.image;
  // a hero made from the event's current picture is kept; one made from a
  // picture since replaced is fetched again, so it never wears the new
  // picture's credit
  const current = sheet.hero?.from === image?.sourceUrl;
  if (sheet.hero && current && !force && only.length === 0) continue;
  if (!image) {
    console.log(`${id}: no picture, skipped`);
    continue;
  }
  const title = commonsTitle(image.sourceUrl);
  const url = title && (await bigUrl(title));
  if (!url) {
    console.log(`${id}: not a Commons file (${image.sourceUrl}), skipped`);
    continue;
  }
  const res = await fetch(url, { headers: { "User-Agent": AGENT } });
  if (!res.ok) {
    console.log(`${id}: ${res.status} fetching ${url}, skipped`);
    continue;
  }
  const out = path.join(outDir, `${id}.webp`);
  const info = await sharp(Buffer.from(await res.arrayBuffer()))
    .rotate()
    .resize({ width: WIDTH, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toFile(out);
  // the hero sits after `why`, before the sections, in the file
  const { sections, ...head } = sheet as Record<string, unknown>;
  delete head.hero;
  const next = {
    ...head,
    hero: {
      src: `/art/world/large/${id}.webp`,
      width: info.width,
      height: info.height,
      from: image.sourceUrl,
    },
    sections,
  };
  writeFileSync(sheetPath, JSON.stringify(next, null, 2) + "\n");
  console.log(`${id}: ${info.width}×${info.height}`);
  made++;
}
console.log(`${made} hero picture${made === 1 ? "" : "s"} written.`);
