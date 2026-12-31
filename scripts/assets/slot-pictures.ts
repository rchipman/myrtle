/**
 * Openly licensed pictures for the reader's empty slots (image-placeholder-sweep):
 * a chapter's picture in the side panel (content/art/chapters.json) and a
 * key idea's page pictures (content/art/ideas.json). Reads a list of picks;
 * each either reuses a picture already credited in either file (by its src)
 * or fetches a Commons file at up to 1200px wide into public/art.
 *
 *   { chapter: "Gen 13", reuse: "/art/ideas/genesis/x.webp" }
 *   { chapter: "Gen 13", file: "File:X.jpg", sourceUrl, title, credit, alt, focus? }
 *   { idea: "joshua/achans-sin", brief: "...", reuse | file... }
 *   { idea, brief, paragraph: 1, ... }  under that paragraph on a Path card
 *
 * A white mount is cut off as a picture is fetched; `crop` ([left, top,
 * right, bottom], fractions of what is left) cuts a paper edge or caption.
 *
 * An idea pick fills the slot with that brief, or adds a slot with it when
 * there is none. A slot already holding a picture is left alone, so a run can
 * be repeated. A pick with nudity stops the run: it needs a swap made by
 * hand. An entry with `miss` (why nothing fit) is listed and skipped.
 * Pictures stay draft.
 *
 * Usage: npx tsx scripts/assets/slot-pictures.ts <picks.json> [--dry]
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fetchCommons, sleep, type Crop } from "./commons";

const WIDTH = 1200;

type Image = {
  src: string;
  alt: string;
  title: string;
  credit: string;
  sourceUrl: string;
  focus?: [number, number];
  status: "draft" | "approved";
};
type Fetch = {
  file: string;
  sourceUrl: string;
  title: string;
  credit: string;
  alt: string;
  focus?: [number, number];
  crop?: Crop;
  nudity?: true;
};
type Pick = (
  { chapter: string } | { idea: string; brief: string; paragraph?: number }
) &
  ({ reuse: string } | Fetch);

const [listPath, ...flags] = process.argv.slice(2);
const dry = flags.includes("--dry");
if (!listPath) {
  console.error("Usage: tsx scripts/assets/slot-pictures.ts <picks.json>");
  process.exit(1);
}
// a miss ({ chapter, miss: "why" }) is a slot nobody found a picture for:
// listed, then left for a Myrtle scene brief
const entries = JSON.parse(readFileSync(listPath, "utf8")) as (
  Pick | { chapter?: string; idea?: string; miss: string }
)[];
const picks = entries.filter((p): p is Pick => !("miss" in p));
for (const m of entries)
  if ("miss" in m) console.log(`${m.chapter ?? m.idea}: missed, ${m.miss}`);
const root = process.cwd();
const chaptersFile = path.join(root, "content/art/chapters.json");
const ideasFile = path.join(root, "content/art/ideas.json");
const chapters = JSON.parse(readFileSync(chaptersFile, "utf8")) as {
  chapters: Record<string, Image>;
};
const ideas = JSON.parse(readFileSync(ideasFile, "utf8")) as {
  ideas: Record<string, { brief: string; paragraph?: number; image?: Image }[]>;
};

const bare = picks.filter((p) => "nudity" in p && p.nudity);
if (bare.length) {
  console.error(
    `Nudity needs a swap; add these by hand: ${bare.map(where).join(", ")}`,
  );
  process.exit(1);
}

/** Every credited picture in both files, by src. */
const credited = new Map<string, Image>();
for (const img of Object.values(chapters.chapters)) credited.set(img.src, img);
for (const slots of Object.values(ideas.ideas))
  for (const s of slots) if (s.image) credited.set(s.image.src, s.image);

function where(p: Pick) {
  return "chapter" in p ? p.chapter : `${p.idea} (${p.brief})`;
}

/**
 * "File:Gustave Doré - Lot (1866).jpg" → "gustave-dore-lot-1866-3f2a9c", the
 * hash of the whole name (and of any crop) keeping two files that read alike,
 * or two cuts of one file, apart.
 */
const slug = (file: string, crop?: Crop) =>
  file
    .replace(/^File:/, "")
    .replace(/\.[a-z]+$/i, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) +
  "-" +
  createHash("sha1")
    .update(crop ? `${file} ${crop}` : file)
    .digest("hex")
    .slice(0, 6);

async function picture(p: Pick, src: string): Promise<Image> {
  if ("reuse" in p) {
    const img = credited.get(p.reuse);
    if (!img) throw new Error(`${where(p)}: no credited picture ${p.reuse}`);
    return structuredClone(img);
  }
  const out = path.join(root, "public", src);
  if (!dry && !existsSync(out)) {
    await fetchCommons(p.file, out, WIDTH, p.crop);
    await sleep(1500);
  }
  return {
    src,
    alt: p.alt,
    title: p.title,
    credit: p.credit,
    sourceUrl: p.sourceUrl,
    focus: p.focus ?? [0.5, 0.5],
    status: "draft",
  };
}

let failed = 0;
for (const p of picks) {
  try {
    if ("chapter" in p) {
      if (!/^[1-3]?[A-Z][A-Za-z]+ [1-9][0-9]*$/.test(p.chapter))
        throw new Error(`not a chapter, like "Gen 22"`);
      if (chapters.chapters[p.chapter]) {
        console.log(`${p.chapter}: has a picture, left alone`);
        continue;
      }
      // a fetched picture takes the chapter's name unless an earlier picture
      // has it (still shown elsewhere, as a path's own art), then its file's
      // (slide-art-fit: Luke 24's new picture kept the old file otherwise)
      const plain = `/art/chapters/${p.chapter.toLowerCase().replace(" ", "-")}.webp`;
      const src =
        "file" in p && existsSync(path.join(root, "public", plain))
          ? `/art/chapters/${slug(p.file, p.crop)}.webp`
          : plain;
      chapters.chapters[p.chapter] = await picture(p, src);
      console.log(`${p.chapter}: ${chapters.chapters[p.chapter].src}`);
    } else {
      const [book, id] = p.idea.split("/");
      const known = existsSync(
        path.join(root, "content/books", book, "ideas", `${id}.json`),
      );
      if (!ideas.ideas[p.idea] && !known) throw new Error("no such idea");
      let slot = ideas.ideas[p.idea]?.find((s) => s.brief === p.brief);
      if (slot?.image) {
        console.log(`${where(p)}: has a picture, left alone`);
        continue;
      }
      const src =
        "file" in p ? `/art/ideas/${book}/${slug(p.file, p.crop)}.webp` : "";
      // the idea's entry is made only once its picture is in hand: a failed
      // fetch leaves no empty list, which the manifest refuses
      const image = await picture(p, src);
      if (!slot) (ideas.ideas[p.idea] ??= []).push((slot = { brief: p.brief }));
      if (p.paragraph !== undefined) slot.paragraph = p.paragraph;
      slot.image = image;
      console.log(`${where(p)}: ${image.src}`);
    }
  } catch (e) {
    failed++;
    console.error(`${where(p)}: ${(e as Error).message}`);
  }
}

if (!dry) {
  // content/art is outside prettier: keep each file's own layout (two-space
  // JSON, with or without its last newline), so a run's diff is its picks
  for (const [file, data] of [
    [chaptersFile, chapters],
    [ideasFile, ideas],
  ] as const) {
    const end = readFileSync(file, "utf8").endsWith("\n") ? "\n" : "";
    writeFileSync(file, JSON.stringify(data, null, 2) + end);
  }
}
if (failed) {
  console.error(`${failed} picks failed`);
  process.exit(1);
}
