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
/** The longest wait (seconds) Commons may ask for before a fetch gives up. */
const LONGEST_WAIT = 60;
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
    // Commons says how long to wait: a long wait fails at once, for a later
    // run, since asking again sooner only keeps the limit on
    const wait = Number(res.headers.get("retry-after")) || 5 * (tries + 1);
    if (res.status !== 429 || tries >= 4 || wait > LONGEST_WAIT)
      throw new Error(`${url}: ${res.status}, retry after ${wait} s`);
    await sleep(wait * 1000);
  }
}

/** What to keep of a picture, as fractions of it: [left, top, right, bottom]. */
export type Crop = [number, number, number, number];

const MOUNT_WHITE = 238;
/** A line counts as mount when nearly all of it is white: scans have specks. */
const MOUNT_SHARE = 0.95;
const MOUNT_DEEPEST = 0.12;

/**
 * Cuts a white mount off a picture (the Sweet Media Bible illustrations all
 * carry one). Only when it runs round all four sides: a white sky or a pale
 * floor on one side is the picture's own.
 */
export async function trimMount(raw: Buffer): Promise<Buffer> {
  // PNG between steps, so only the final WebP loses anything
  const upright = await sharp(raw).rotate().png().toBuffer();
  const { data, info } = await sharp(upright)
    .flatten({ background: "#fff" })
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels } = info;
  const white = (x: number, y: number) => {
    const at = (y * w + x) * channels;
    for (let c = 0; c < channels; c++)
      if (data[at + c] <= MOUNT_WHITE) return false;
    return true;
  };
  const depth = (across: number, along: number, at: typeof white) => {
    const most = Math.floor(across * MOUNT_DEEPEST);
    let d = 0;
    for (; d < most; d++) {
      let n = 0;
      for (let i = 0; i < along; i++) if (at(d, i)) n++;
      if (n / along < MOUNT_SHARE) break;
    }
    return d;
  };
  const sides = [
    depth(w, h, white),
    depth(h, w, (d, i) => white(i, d)),
    depth(w, h, (d, i) => white(w - 1 - d, i)),
    depth(h, w, (d, i) => white(i, h - 1 - d)),
  ];
  if (sides.some((d) => d === 0)) return upright;
  // a little further in, past the soft edge between mount and picture
  const soft = Math.ceil(w * 0.008);
  const [left, top, right, bottom] = sides.map((d) => d + soft);
  return sharp(upright)
    .extract({ left, top, width: w - left - right, height: h - top - bottom })
    .png()
    .toBuffer();
}

/** Keeps the part of a picture `crop` names. */
export async function keep(raw: Buffer, [l, t, r, b]: Crop): Promise<Buffer> {
  const { width, height } = await sharp(raw).metadata();
  // round the edges, not the size, so a crop never runs past the picture
  const left = Math.round(l * width);
  const top = Math.round(t * height);
  return sharp(raw)
    .extract({
      left,
      top,
      width: Math.round(r * width) - left,
      height: Math.round(b * height) - top,
    })
    .png()
    .toBuffer();
}

/**
 * Fetches a Commons file ("File:X.jpg") to `out` as WebP, at most `width`
 * wide, clear of a white mount, then cut to `crop` when one is given.
 */
export async function fetchCommons(
  file: string,
  out: string,
  width: number,
  crop?: Crop,
) {
  mkdirSync(path.dirname(out), { recursive: true });
  const clear = await trimMount(await download(await thumbUrl(file)));
  await sharp(crop ? await keep(clear, crop) : clear)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(out);
}
