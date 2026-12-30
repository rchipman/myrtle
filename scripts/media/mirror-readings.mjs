#!/usr/bin/env node
// Copies the Bible readings Myrtle plays to the media host's bucket
// (readings-mirror-r2, 2026-12-20), so a busy month never leans on
// openbible.com or archive.org. Every reading URL in data/audio is fetched
// once and stored at readings/<host><path>, with its source URL and licence
// on the object; a key the bucket already has is skipped, so a stopped run
// just starts again.
//
// Each file is made smaller and level on the way (Rob, 2026-12-26 and
// 2026-12-28): 48 kbps mono AAC in .m4a at 44.1 kHz, its index first so it
// starts and seeks at once, at the narrator's -17.5 LUFS (EBU R128, measured,
// then ffmpeg's loudnorm, true peak -1.5 dBTP), so a reading and the narrator
// play at one volume with no gain in the player. The settings and the measured
// loudness are kept on the object. The words stay where the timings have them.
// Needs ffmpeg with Apple's AAC encoder (aac_at), so a Mac.
//
//   npm run media:mirror-readings               copy what's missing
//   npm run media:mirror-readings -- --dry-run  count what it would copy
//   npm run media:mirror-readings -- --only souer  URLs containing "souer"
//   npm run media:mirror-readings -- --redo  copy again what's there too
//   npm run media:mirror-readings -- --encoders 2  encode two at a time, for a
//     long copy while others build (half the cores otherwise)
//   npm run media:mirror-readings -- --if-on  only while the mirror is on
//   npm run media:mirror-readings -- --drop-mp3  delete the first copies, made
//     as MP3, that have an .m4a beside them (with --dry-run, count them)
//
// Settings as media:sync reads them (R2_* in .env). Turn the mirror on with
// NEXT_PUBLIC_READINGS_MIRROR=1 in .env.production once a run reports
// nothing left to copy; until then the readings stream from their sources.
// While it is on, build:main runs it with --if-on before the build and stops
// if any reading can't be copied, so no page asks the host for one it lacks.
// (A copy that fails at play time isn't retried from the source: each player
// has its own error, seek and play handling, and the host being down is
// media-fail-soft's job.)

import { execFile } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { r2 } from "./r2.mjs";
import { ENV_FILES } from "./sync-r2.mjs";

const ROOT = new URL("../../", import.meta.url).pathname;
export const HOSTS = ["openbible.com", "archive.org", "www.archive.org"];
const PREFIX = "readings/";
const run = promisify(execFile);

/** What every copy is made to: the narrator's level (narrators.ts). */
export const TARGET = { lufs: -17.5, peak: -1.5, kbps: 48, hz: 44100 };
/** How far off the target a finished copy may be, in LU. */
const TOLERANCE = 1;
/** Rob, 2026-12-26: the whole bucket stays under R2's free 10 GB. */
const BUCKET_MAX_GB = 8;

/** Every reading file named in a JSON text: url to the note beside it. */
export function readingUrls(json) {
  const found = new Map();
  const visit = (v, note) => {
    if (typeof v === "string") {
      let u;
      try {
        u = new URL(v);
      } catch {
        return;
      }
      if (HOSTS.includes(u.hostname) && /\.mp3$/i.test(u.pathname))
        found.set(`https://${u.hostname}${u.pathname}`, note);
    } else if (Array.isArray(v)) v.forEach((x) => visit(x, note));
    else if (v && typeof v === "object") {
      const here = typeof v.source === "string" ? v.source : note;
      for (const x of Object.values(v)) visit(x, here);
    }
  };
  visit(json, "");
  return found;
}

/** The bucket key for a reading URL: readings/<host><path>, as .m4a. */
export function keyFor(url) {
  return mp3KeyFor(url).replace(/\.mp3$/i, ".m4a");
}

/** Where the first copies went, made as MP3 (until 2026-12-30). */
export function mp3KeyFor(url) {
  const u = new URL(url);
  return `${PREFIX}${u.hostname}${decodeURIComponent(u.pathname)}`;
}

/** The MP3 copies to delete: only a reading's own, and only once its .m4a is
 * in the bucket too. */
export function mp3sToDrop(urls, have) {
  return [...urls]
    .filter((u) => have.has(keyFor(u)) && have.has(mp3KeyFor(u)))
    .map(mp3KeyFor);
}

/** S3 metadata takes plain ASCII: anything else is dropped. */
export const ascii = (s) => s.replace(/[^\x20-\x7e]/g, "").slice(0, 500);

/** Runs at most `n` jobs at once, the rest in the order they came. */
export function turns(n) {
  let free = n;
  const waiting = [];
  return async (job) => {
    if (free > 0) free--;
    else await new Promise((go) => waiting.push(go));
    try {
      return await job();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else free++;
    }
  };
}

/** loudnorm's report, the last {...} ffmpeg prints. */
export function loudnormReport(stderr) {
  const m = /\{[^{}]*"input_i"[^{}]*\}/.exec(stderr);
  if (!m) throw new Error("ffmpeg gave no loudness report");
  return Object.fromEntries(
    Object.entries(JSON.parse(m[0])).map(([k, v]) => [
      k,
      k === "normalization_type" ? v : Number(v),
    ]),
  );
}

/** The first pass, by ebur128's summary: loudnorm's own first pass measures
 * the same four numbers in five times as long. */
export function ebur128Report(stderr) {
  const end = stderr.slice(stderr.lastIndexOf("Integrated loudness:"));
  const [i, thresh, lra, peak] = [
    /I:\s+(-?[\d.]+) LUFS/,
    /Threshold:\s+(-?[\d.]+) LUFS/,
    /LRA:\s+(-?[\d.]+) LU/,
    /Peak:\s+(-?[\d.]+) dBFS/,
  ].map((re) => Number(re.exec(end)?.[1] ?? NaN));
  if ([i, thresh, lra, peak].some(Number.isNaN))
    throw new Error("ffmpeg gave no loudness summary");
  return {
    input_i: i,
    input_tp: peak,
    input_lra: lra,
    input_thresh: thresh,
  };
}

/** The second pass's filter, from what the first measured. The range is let
 * be as wide as the reading's own, so only a peak makes loudnorm limit.
 * `lufs` is the level asked for, when it isn't the target itself. */
export function loudnormFilter(m, lufs = TARGET.lufs) {
  const lra = Math.min(50, Math.max(11, Math.ceil(m.input_lra)));
  return `loudnorm=I=${lufs}:TP=${TARGET.peak}:LRA=${lra}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:linear=true:print_format=json`;
}

async function fetchReading(url) {
  const res = await fetch(url, {
    headers: { "user-agent": "Myrtle media mirror" },
  });
  if (!res.ok) throw new Error(`${res.status}`);
  const type = res.headers.get("content-type") ?? "";
  if (!/audio|octet-stream/.test(type)) throw new Error(`not audio (${type})`);
  return Buffer.from(await res.arrayBuffer());
}

/** One reading re-encoded at the narrator's level, in its own folder. */
async function level(bytes) {
  const dir = mkdtempSync(join(tmpdir(), "myrtle-reading-"));
  const from = join(dir, "in.mp3");
  const to = join(dir, "out.m4a");
  const ffmpeg = async (args) =>
    (
      await run("ffmpeg", ["-hide_banner", "-nostats", "-y", ...args], {
        maxBuffer: 64 * 1024 * 1024,
      })
    ).stderr;
  try {
    writeFileSync(from, bytes);
    const measured = ebur128Report(
      await ffmpeg([
        ...["-i", from, "-map", "0:a:0", "-ac", "1"],
        ...["-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"],
      ]),
    );
    const make = async (lufs) =>
      loudnormReport(
        await ffmpeg([
          ...["-i", from, "-map", "0:a:0", "-ac", "1"],
          ...["-af", loudnormFilter(measured, lufs), "-ar", String(TARGET.hz)],
          ...["-c:a", "aac_at", "-b:a", `${TARGET.kbps}k`],
          ...["-map_metadata", "-1", "-movflags", "+faststart", to],
        ]),
      );
    const off = (m) => m.output_i - TARGET.lufs;
    let made = await make(TARGET.lufs);
    // Held down by a loud peak: once more, asking for as much more as it lost.
    if (Math.abs(off(made)) > TOLERANCE)
      made = await make(+(TARGET.lufs - off(made)).toFixed(2));
    if (!(Math.abs(off(made)) <= TOLERANCE))
      throw new Error(`came out at ${made.output_i} LUFS`);
    return { body: readFileSync(to), measured, made };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function* jsonFiles(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* jsonFiles(p);
    else if (name.endsWith(".json")) yield p;
  }
}

async function main() {
  for (const f of ENV_FILES) {
    if (existsSync(join(ROOT, f))) process.loadEnvFile(join(ROOT, f));
  }
  const argv = process.argv.slice(2);
  const dry = argv.includes("--dry-run");
  if (
    argv.includes("--if-on") &&
    // on as src/lib/media.ts has it: the switch and a media host
    (process.env.NEXT_PUBLIC_READINGS_MIRROR !== "1" ||
      !(process.env.NEXT_PUBLIC_MEDIA_BASE ?? "").trim())
  ) {
    console.log(
      "media:mirror-readings: the readings mirror is off; nothing to do",
    );
    return;
  }
  const only = argv.includes("--only") ? argv[argv.indexOf("--only") + 1] : "";
  const urls = new Map();
  for (const f of jsonFiles(join(ROOT, "data/audio"))) {
    for (const [u, note] of readingUrls(JSON.parse(readFileSync(f, "utf8"))))
      if (!only || u.includes(only)) urls.set(u, note || urls.get(u) || "");
  }
  const env = process.env;
  const missing = [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET",
  ].filter((k) => !env[k]);
  if (missing.length) {
    console.log(
      `media:mirror-readings: ${urls.size} reading files in data/audio; ${dry ? "no bucket to compare" : "can't copy"} (${missing.join(", ")} unset)`,
    );
    if (!dry) process.exit(1);
    return;
  }
  const bucket = r2({
    accountId: env.R2_ACCOUNT_ID,
    accessKey: env.R2_ACCESS_KEY_ID,
    secretKey: env.R2_SECRET_ACCESS_KEY,
    bucket: env.R2_BUCKET,
  });
  if (argv.includes("--drop-mp3")) {
    const drop = mp3sToDrop(urls.keys(), await bucket.list(PREFIX));
    console.log(
      `media:mirror-readings: ${drop.length} MP3 copies with an .m4a beside them${dry ? "" : ", deleting"}`,
    );
    if (dry) return;
    for (const key of drop) await bucket.remove(key);
    if (!(await reportSize(bucket))) process.exit(1);
    return;
  }
  const have = argv.includes("--redo") ? new Map() : await bucket.list(PREFIX);
  // Distinct keys: www.archive.org and archive.org stay apart, as the
  // players ask for each by the URL in the data.
  const todo = [...urls].filter(([u]) => !have.has(keyFor(u)));
  console.log(
    `media:mirror-readings: ${urls.size} reading files, ${urls.size - todo.length} already copied, ${todo.length} to copy`,
  );
  if (dry) return;
  let done = 0;
  let failed = 0;
  // Two downloads at a time from each site: these are other people's servers.
  // The encoding is this Mac's own work, on half its cores, or on as many as
  // --encoders says: a long copy at half holds up the studio's queued builds.
  const asked = Number(argv[argv.indexOf("--encoders") + 1]);
  const encode = turns(
    argv.includes("--encoders") && asked >= 1
      ? Math.floor(asked)
      : Math.max(2, Math.floor(availableParallelism() / 2)),
  );
  const site = (u) => new URL(u).hostname.replace(/^www\./, "");
  const queues = Map.groupBy(todo, ([u]) => site(u));
  await Promise.all(
    [...queues.values()].flatMap((queue) => {
      const download = turns(2);
      return Array.from({ length: 6 }, async () => {
        for (let next = queue.shift(); next; next = queue.shift()) {
          const [url, note] = next;
          try {
            const bytes = await download(() => fetchReading(url));
            const { body, measured, made } = await encode(() => level(bytes));
            await bucket.put(keyFor(url), body, {
              "content-type": "audio/mp4",
              "cache-control": "public, max-age=2592000",
              "x-amz-meta-source": ascii(url),
              "x-amz-meta-licence": ascii(note || "public domain"),
              "x-amz-meta-encoded": `aac ${TARGET.kbps} kbps mono ${TARGET.hz} Hz, ffmpeg aac_at`,
              "x-amz-meta-loudness": `measured ${measured.input_i} LUFS ${measured.input_tp} dBTP, target ${TARGET.lufs} LUFS ${TARGET.peak} dBTP, made ${made.output_i} LUFS (ebur128, then loudnorm, ${made.normalization_type})`,
            });
            done++;
            if (done % 50 === 0)
              console.log(`  ${done} of ${todo.length} copied`);
          } catch (e) {
            failed++;
            // ffmpeg's reason is the end of its stderr, after the command
            const why = (e.stderr || e.message).trim().slice(-300);
            console.warn(`  skipped ${url}: ${why}`);
          }
        }
      });
    }),
  );
  console.log(
    `media:mirror-readings: copied ${done}${failed ? `, ${failed} failed (run again to retry)` : ", nothing left to copy"}`,
  );
  const fits = await reportSize(bucket);
  if (failed || !fits) process.exit(1);
}

/** Says what the whole bucket holds; false when that is over the limit. */
async function reportSize(bucket) {
  const sizes = new Map();
  await bucket.list("", sizes);
  const gb = [...sizes.values()].reduce((a, b) => a + b, 0) / 1e9;
  console.log(
    `media:mirror-readings: the bucket holds ${sizes.size} files, ${gb.toFixed(2)} GB (kept under ${BUCKET_MAX_GB})`,
  );
  return gb <= BUCKET_MAX_GB;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(`media:mirror-readings: ${e.message}`);
    process.exit(1);
  });
}
