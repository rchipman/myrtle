#!/usr/bin/env node
/**
 * Takes the voice model's burst of static off the end of published narrator
 * clips (narration-clip-tail-static), with no new voicing: each mp3 is
 * decoded, its pad taken off, the burst cut, the last word faded and padded
 * again (shapeTail, the same cut narrate.mjs makes on a new clip), and
 * encoded as narrate.mjs encodes (24 kHz mono, 48 kbps). The path's manifest
 * gets each clip's new length, and no word in its timings runs past it.
 *
 *   npm run audio:clip-tails -- <path id>     one path's clips
 *   npm run audio:clip-tails -- --names       the names (public/audio/names)
 *   npm run audio:clip-tails -- --all         every path's, and the names'
 *   npm run audio:clip-tails -- --check       list clips that still end in
 *                                             static, exit 1 if any (no writes)
 *
 * Writes in place; prints each changed clip's length before and after. A
 * clip with no burst is left as it is, so a second run changes nothing.
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  CLIP_RATE,
  fitWords,
  shapeTail,
  staticTail,
} from "./narration-clip.mjs";
import { stamp } from "./clip-versions.mjs";

const PATHS = "public/audio/paths";
// a deep dive's clips, under the id dive-<dive> (narrate.mjs)
const DIVES = "public/audio/dives";
const clipDir = (id) =>
  id.startsWith("dive-") ? path.join(DIVES, id.slice(5)) : path.join(PATHS, id);
const NAMES = "public/audio/names";
const args = process.argv.slice(2);
const check = args.includes("--check");
const all = args.includes("--all") || check;
const only = args.filter((a) => !a.startsWith("--"));
if (!all && !only.length && !args.includes("--names")) {
  console.error("usage: clip-tails.mjs <path id>… | --all | --check");
  process.exit(2);
}

/** A clip's samples, 16-bit mono at CLIP_RATE. */
export function decode(file) {
  const buf = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      file,
      "-f",
      "s16le",
      "-ac",
      "1",
      "-ar",
      String(CLIP_RATE),
      "-",
    ],
    { maxBuffer: 1 << 28 },
  );
  return new Int16Array(buf.buffer, buf.byteOffset, buf.length >> 1);
}

const tmp = mkdtempSync(path.join(os.tmpdir(), "clip-tails-"));
function encode(samples, file) {
  const pcm = path.join(tmp, "clip.pcm");
  writeFileSync(
    pcm,
    Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength),
  );
  const made = path.join(tmp, "clip.mp3");
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "s16le",
    "-ar",
    String(CLIP_RATE),
    "-ac",
    "1",
    "-i",
    pcm,
    "-b:a",
    "48k",
    made,
  ]);
  // beside the clip, then moved over it: a stopped run never leaves half a file
  writeFileSync(`${file}.part`, readFileSync(made));
  renameSync(`${file}.part`, file);
}

// a folder's clips and those in its folders (a Go further read aloud is
// _further--<idea>/deeper-1.mp3, go-further-narrated)
const mp3s = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true })
        .filter((f) => f.endsWith(".mp3"))
        .sort()
        .map((f) => path.join(dir, f))
    : [];

const dirs = (root) =>
  existsSync(root)
    ? readdirSync(root, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
    : [];
const paths = all
  ? [...dirs(PATHS), ...dirs(DIVES).map((d) => `dive-${d}`)]
  : only;

const ms = (n) => Math.round((n / CLIP_RATE) * 1000);
let changed = 0;
let still = 0;
let total = 0;

function run(file, onChange) {
  total++;
  const before = decode(file);
  if (check) {
    if (staticTail(before)) {
      still++;
      console.log(`static: ${file}`);
    }
    return;
  }
  const after = shapeTail(before);
  // unchanged, its length still goes to the manifest, so a stopped run heals
  if (after === before) return onChange?.(ms(before.length));
  encode(after, file);
  changed++;
  const now = decode(file);
  if (staticTail(now)) {
    still++;
    console.log(`still static: ${file}`);
  }
  console.log(
    `${file}: ${(ms(before.length) / 1000).toFixed(2)} s -> ${(ms(now.length) / 1000).toFixed(2)} s`,
  );
  onChange?.(ms(now.length));
}

for (const id of paths) {
  const manifestFile = `data/audio/narration/${id}.json`;
  const wordsFile = `data/audio/narration/${id}.words.json`;
  const manifest = existsSync(manifestFile)
    ? JSON.parse(readFileSync(manifestFile, "utf8"))
    : null;
  const words = existsSync(wordsFile)
    ? JSON.parse(readFileSync(wordsFile, "utf8"))
    : null;
  // a clip's key in the manifest, by its file under the path's folder (a
  // Go further's deeper-1.mp3 is one in each idea's folder)
  const dir = clipDir(id);
  const under = (src) => src.split(`/${path.basename(dir)}/`).pop();
  const keyOf = new Map(
    Object.entries(manifest ?? {}).map(([k, c]) => [under(c.src), k]),
  );
  for (const file of mp3s(dir))
    run(file, (length) => {
      // every clip: changed, or already shaped by a run that stopped
      const key = keyOf.get(path.relative(dir, file));
      if (!key) return;
      manifest[key].ms = length;
      if (words?.[key]) fitWords(words[key], length);
    });
  // a trimmed clip is a new URL (clip-versions)
  if (!check && manifest) stamp(manifest);
  if (!check && manifest)
    writeFileSync(manifestFile, JSON.stringify(manifest, null, 1) + "\n");
  if (!check && words) writeFileSync(wordsFile, JSON.stringify(words) + "\n");
}
if (all || args.includes("--names")) {
  // a voiced name plays to its `end` (SayName): the clip's new length
  const voicedFile = "data/names/voiced.json";
  const voiced = JSON.parse(readFileSync(voicedFile, "utf8"));
  const bySrc = new Map(
    Object.values(voiced).map((v) => [path.basename(v.src), v]),
  );
  for (const file of mp3s(NAMES))
    run(file, (length) => {
      const v = bySrc.get(path.basename(file));
      if (v) v.end = length;
    });
  if (!check) writeFileSync(voicedFile, JSON.stringify(voiced, null, 1) + "\n");
}

rmSync(tmp, { recursive: true, force: true });
console.log(
  check
    ? `${still} of ${total} clips end in static`
    : `${changed} of ${total} clips reshaped; ${still} still end in static`,
);
if (still) process.exit(1);
