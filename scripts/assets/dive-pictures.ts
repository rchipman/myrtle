/**
 * Openly licensed pictures for a deep dive's slots (moses-dive-art). Reads a
 * list of picks, fetches each Commons file at up to 1600px wide into
 * public/art/dives/<dive>/<name>.webp, and writes the credited picture into
 * content/deep-dives/<dive>.json at its slot:
 *
 *   hero, sittings[n].hero, sections[n].art   that slot's art
 *   sections[n].inserts[m]                    a figure's art, or a gallery's
 *   sections[n].inserts[m].items[k]           one gallery item's art
 *   sections[n]                               a new wide figure in a section
 *                                             with none (needs brief, caption, after)
 *
 * Usage: npx tsx scripts/assets/dive-pictures.ts <picks.json> [--dry]
 * A pick: { dive, where, file: "File:X.jpg", sourceUrl, title, credit, alt,
 * focus?, nudity?, brief?, caption?, after? }. A slot already holding a
 * picture is left alone, so a run can be repeated. A pick with nudity stops
 * the run: it needs a swap made by hand. Content stays draft.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import prettier from "prettier";

const WIDTH = 1600;
/** Commons serves only its standard thumbnail widths without throttling. */
const FETCH_WIDTH = 1920;
const AGENT =
  "myrtle-art-fetch/1.0 (public-domain and CC art for a Bible study app)";

type Pick = {
  dive: string;
  where: string;
  file: string;
  sourceUrl: string;
  title: string;
  credit: string;
  alt: string;
  focus?: [number, number];
  nudity?: true;
  brief?: string;
  caption?: string;
  after?: number;
};

const [listPath, ...flags] = process.argv.slice(2);
const dry = flags.includes("--dry");
if (!listPath) {
  console.error("Usage: tsx scripts/assets/dive-pictures.ts <picks.json>");
  process.exit(1);
}
const picks = JSON.parse(readFileSync(listPath, "utf8")) as Pick[];
const root = process.cwd();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** "sections[3].inserts[0]" → its file name, "sections-3-inserts-0". */
const slug = (where: string) =>
  where
    .replace(/[[\].]+/g, "-")
    .replace(/-+$/, "")
    .toLowerCase();

/** The Commons thumbnail URL for a file, at FETCH_WIDTH or its own width. */
async function thumbUrl(file: string) {
  const api = new URL("https://commons.wikimedia.org/w/api.php");
  api.search = new URLSearchParams({
    action: "query",
    titles: file,
    prop: "imageinfo",
    iiprop: "url|size",
    iiurlwidth: String(FETCH_WIDTH),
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
  // a busy Commons answers in plain words, not JSON: wait and ask again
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
  return info.width > FETCH_WIDTH && info.thumburl ? info.thumburl : info.url;
}

async function download(url: string): Promise<Buffer> {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { headers: { "User-Agent": AGENT } });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status !== 429 || tries >= 4)
      throw new Error(`${url}: ${res.status}`);
    await sleep(5000 * (tries + 1));
  }
}

/** The object at a slot, creating a section's new figure when asked. */
function slotArt(dive: Record<string, unknown>, p: Pick) {
  const steps = [...p.where.matchAll(/(\w+)(?:\[(\d+)\])?/g)].map((m) => ({
    key: m[1],
    i: m[2] === undefined ? undefined : Number(m[2]),
  }));
  let at: Record<string, unknown> = dive;
  for (const { key, i } of steps) {
    const next = at[key] as unknown;
    at = (i === undefined ? next : (next as unknown[])[i]) as Record<
      string,
      unknown
    >;
    if (!at) throw new Error(`${p.dive} ${p.where}: no such slot`);
  }
  const last = steps.at(-1)!;
  // a section: a new wide figure among its paragraphs
  if (last.key === "sections" && steps.length === 1) {
    if (!p.brief || !p.caption || p.after === undefined)
      throw new Error(`${p.where}: a new figure needs brief, caption, after`);
    const inserts = ((at.inserts as unknown[]) ??= []) as Record<
      string,
      unknown
    >[];
    // run again, the figure made last time is found by its brief
    const made = inserts.find(
      (x) =>
        x.kind === "figure" &&
        (x.art as Record<string, unknown>)?.brief === p.brief,
    );
    if (made) return made.art as Record<string, unknown>;
    const figure = {
      kind: "figure",
      after: p.after,
      layout: "wide",
      caption: p.caption,
      art: { brief: p.brief },
    };
    inserts.push(figure);
    inserts.sort((a, b) => (a.after as number) - (b.after as number));
    return figure.art as Record<string, unknown>;
  }
  // a figure or gallery item holds its picture in `art`
  return (at.kind === "figure" || "year" in at ? at.art : at) as Record<
    string,
    unknown
  >;
}

// a picture with nudity needs its swap (validate refuses it without), which
// this script can't make: crop one by hand and add it instead
const bare = picks.filter((p) => p.nudity);
if (bare.length) {
  console.error(
    `Nudity needs a swap; add these by hand: ${bare.map((p) => `${p.dive} ${p.where}`).join(", ")}`,
  );
  process.exit(1);
}

const dives = new Map<string, Record<string, unknown>>();
for (const p of picks) {
  const file = path.join(root, "content/deep-dives", `${p.dive}.json`);
  if (!dives.has(p.dive))
    dives.set(p.dive, JSON.parse(readFileSync(file, "utf8")));
  const art = slotArt(dives.get(p.dive)!, p);
  if (art.image) {
    console.log(`${p.dive} ${p.where}: has a picture, left alone`);
    continue;
  }
  const src = `/art/dives/${p.dive}/${slug(p.where)}.webp`;
  const out = path.join(root, "public", src);
  if (!dry && !existsSync(out)) {
    mkdirSync(path.dirname(out), { recursive: true });
    const raw = await download(await thumbUrl(p.file));
    await sharp(raw)
      .rotate()
      .resize({ width: WIDTH, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(out);
    await sleep(1500);
  }
  art.image = {
    src,
    alt: p.alt,
    title: p.title,
    credit: p.credit,
    sourceUrl: p.sourceUrl,
    focus: p.focus ?? [0.5, 0.5],
    status: "draft",
  };
  console.log(`${p.dive} ${p.where}: ${src}`);
}

if (!dry)
  for (const [id, dive] of dives) {
    const file = path.join(root, "content/deep-dives", `${id}.json`);
    const text = await prettier.format(JSON.stringify(dive), {
      ...(await prettier.resolveConfig(file)),
      filepath: file,
    });
    writeFileSync(file, text);
  }
