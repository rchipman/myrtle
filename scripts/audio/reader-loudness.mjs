#!/usr/bin/env node
/**
 * How loud each scripture reader is beside the narrator
 * (narrator-reader-loudness-match): EBU R128 integrated loudness, by ffmpeg,
 * of ten chapters per voice across both testaments (the first three minutes
 * of each chapter's window), and of ten of the narrator's clips. Prints each
 * voice's median and the gain that brings it to the narrator's level; the
 * gains go in src/lib/content/narrators.ts by hand.
 *
 *   node scripts/audio/reader-loudness.mjs [--secs 180] [--mirror]
 *
 * --mirror measures the media host's copies instead, which are made at
 * -17.5 LUFS (TARGET in scripts/media/mirror-readings.mjs), and fails if a
 * voice's median is more than 1 LU from that, or a copy can't be measured. Chapters a
 * voice has no timings for aren't copied, so they are left out.
 *
 * Reads the readings from their own sites (openbible.com, archive.org) and
 * the narrator's clips from public/audio. Needs ffmpeg.
 */
import { execFile } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { keyFor, readingUrls, TARGET } from "../media/mirror-readings.mjs";

const run = promisify(execFile);
const ROOT = process.cwd();
const secsArg = process.argv.indexOf("--secs");
const SECS = secsArg > 0 ? Number(process.argv[secsArg + 1]) : 180;

const MIRROR = process.argv.includes("--mirror");
const HOST = "https://media.myrtlebible.org";

/** With --mirror, the readings that are copied: those data/audio names. */
const COPIED = new Set();
if (MIRROR)
  for (const f of readdirSync(join(ROOT, "data/audio"), { recursive: true }))
    if (f.endsWith(".json"))
      for (const u of readingUrls(
        JSON.parse(readFileSync(join(ROOT, "data/audio", f), "utf8")),
      ).keys())
        COPIED.add(u);

/** Ten chapters, five from each testament. */
const CHAPTERS = [
  ["Gen", 1],
  ["Exod", 3],
  ["Judg", 6],
  ["Ps", 23],
  ["Isa", 53],
  ["Matt", 5],
  ["Luke", 15],
  ["John", 1],
  ["Acts", 2],
  ["Rom", 8],
];

const timings = (dir, osis, ch) => {
  const f = join(ROOT, "data/audio", dir, osis, `${ch}.json`);
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : null;
};

/** openbible.com's AI voices sit beside Bob Souer's files, named alike. */
const souerTo = (folder, prefix, suffix) => (src) =>
  src
    .replace("/souer/BSB_", `/${folder}/${prefix}_`)
    .replace(/\.mp3$/, `_${suffix}.mp3`);

/** Each voice in narrators.ts: where its chapter's file and window are. */
const VOICES = {
  "BSB souer": (o, c) => windowOf(timings("bsb", o, c)),
  "BSB sophia": ai("sophia", "BSB", "S"),
  "BSB david": ai("david", "BSB", "D"),
  "BSB arabella": ai("arabella", "BSB", "A"),
  "BSB frederick-surrey": ai("bsb_frederick_surrey", "BSB", "FS"),
  "KJV armenta": (o, c) => {
    const t = timings("kjv", o, c);
    // a chapter another LibriVox reader stands in for is not his
    return t && !t.note ? windowOf(t) : null;
  },
  "KJV sophia": ai("kjv_sophia", "KJV", "S"),
};

function windowOf(t) {
  if (!t || t.pieces) return null;
  return { src: t.src, start: (t.start ?? 0) / 1000 };
}

function ai(folder, prefix, suffix) {
  const to = souerTo(folder, prefix, suffix);
  return (o, c) => {
    const t = timings("bsb", o, c);
    return t ? { src: to(t.src), start: 0 } : null;
  };
}

async function lufs(src, start) {
  try {
    const { stderr } = await run(
      "ffmpeg",
      [
        "-hide_banner",
        "-nostats",
        "-ss",
        String(start),
        "-t",
        String(SECS),
        "-i",
        src,
        "-af",
        "ebur128",
        "-f",
        "null",
        "-",
      ],
      { maxBuffer: 64 * 1024 * 1024 },
    );
    const m = /Integrated loudness:\s+I:\s+(-?[\d.]+) LUFS/.exec(stderr);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Ten of the narrator's clips, one from each of ten paths. */
function narratorClips() {
  const dir = join(ROOT, "data/audio/narration");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.endsWith(".words.json"))
    .slice(0, 10)
    .map((f) => {
      const m = JSON.parse(readFileSync(join(dir, f), "utf8"));
      const clips = Object.values(m).filter(
        (c) => c && typeof c.src === "string" && c.ms > 20000,
      );
      return clips[0] && join(ROOT, "public", clips[0].src);
    })
    .filter(Boolean);
}

const results = {};
const narr = await Promise.all(narratorClips().map((f) => lufs(f, 0)));
const target = median(narr.filter((x) => x != null));
results.narrator = { median: target, each: narr };
await Promise.all(
  Object.entries(VOICES).map(async ([name, at]) => {
    const each = await Promise.all(
      CHAPTERS.map(async ([o, c]) => {
        const w = at(o, c);
        if (!w || (MIRROR && !COPIED.has(w.src))) return null;
        const src = MIRROR ? `${HOST}/${keyFor(w.src)}` : w.src;
        return [`${o} ${c}`, await lufs(src, w.start)];
      }),
    );
    const got = each.filter((e) => e && e[1] != null);
    results[name] = {
      median: got.length ? median(got.map((e) => e[1])) : null,
      each: Object.fromEntries(got),
      unread: each.filter((e) => e && e[1] == null).map((e) => e[0]),
    };
  }),
);
for (const [name, r] of Object.entries(results)) {
  const gain = r.median != null ? +(target - r.median).toFixed(1) : null;
  console.log(
    `${name.padEnd(22)} ${String(r.median).padStart(6)} LUFS` +
      (name === "narrator" ? "" : `  gainDb ${gain}`) +
      `  (${Object.keys(r.each).length} measured)`,
  );
}
console.log(JSON.stringify(results, null, 1));
if (MIRROR) {
  const off = Object.entries(results).filter(
    ([name, r]) =>
      name !== "narrator" &&
      (r.median == null || Math.abs(r.median - TARGET.lufs) > 1),
  );
  const unread = Object.entries(results).flatMap(([n, r]) =>
    (r.unread ?? []).map((c) => `${n} ${c}`),
  );
  if (off.length)
    console.error(
      `not within 1 LU of ${TARGET.lufs} LUFS: ${off.map(([n]) => n).join(", ")}`,
    );
  if (unread.length)
    console.error(`copies that couldn't be measured: ${unread.join(", ")}`);
  if (off.length || unread.length) process.exit(1);
}
