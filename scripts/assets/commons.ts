/**
 * Fetching an openly licensed picture from Wikimedia Commons into public/art,
 * shared by the scripts that fill picture slots (dive-pictures.ts,
 * slot-pictures.ts). Commons serves only its standard thumbnail widths
 * without throttling, and a busy Commons answers in plain words, not JSON.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const FETCH_WIDTH = 1920;
/** The standard widths under it that still make a sharp page picture. */
const SMALLER_WIDTHS = [1280, 960];
const AGENT =
  "myrtle-art-fetch/1.0 (public-domain and CC art for a Bible study app)";

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * The Commons thumbnail URL for a file, at the widest standard width it has.
 * Its original only when it is too small for one: Commons throttles those.
 */
export async function thumbUrl(file: string) {
  const info = await imageInfo(file, FETCH_WIDTH);
  if (info.width > FETCH_WIDTH && info.thumburl) return info.thumburl;
  const smaller = SMALLER_WIDTHS.find((w) => w < info.width);
  if (!smaller) return info.url;
  return (await imageInfo(file, smaller)).thumburl ?? info.url;
}

async function imageInfo(file: string, width: number) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.search = new URLSearchParams({
    action: "query",
    titles: file,
    prop: "imageinfo",
    iiprop: "url|size",
    iiurlwidth: String(width),
    format: "json",
  }).toString();
  type Info = {
    query: {
      pages: Record<
        string,
        { imageinfo?: { thumburl?: string; url: string; width: number }[] }
      >;
    };
  };
  let json: Info | undefined;
  for (let tries = 0; !json; tries++) {
    const res = await fetch(api, { headers: { "User-Agent": AGENT } });
    const text = await res.text();
    const busy = res.status === 429 || res.status >= 500 || res.ok;
    if (res.ok && text.startsWith("{")) json = JSON.parse(text) as Info;
    // a refusal that won't change (400, 403, 404) fails at once
    else if (!busy || tries >= 5)
      throw new Error(`${file}: ${res.status} ${text.slice(0, 200)}`);
    else await sleep(10000 * (tries + 1));
  }
  const info = Object.values(json.query.pages)[0]?.imageinfo?.[0];
  if (!info) throw new Error(`${file}: not on Commons`);
  return info;
}

export async function download(url: string): Promise<Buffer> {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { headers: { "User-Agent": AGENT } });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status !== 429 || tries >= 4)
      throw new Error(`${url}: ${res.status}`);
    await sleep(5000 * (tries + 1));
  }
}

/** Fetches a Commons file ("File:X.jpg") to `out` as WebP, at most `width` wide. */
export async function fetchCommons(file: string, out: string, width: number) {
  mkdirSync(path.dirname(out), { recursive: true });
  const raw = await download(await thumbUrl(file));
  await sharp(raw)
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(out);
}
