#!/usr/bin/env node
// Copies the Bible readings Myrtle plays to the media host's bucket
// (readings-mirror-r2, 2026-12-20), so a busy month never leans on
// openbible.com or archive.org. Every reading URL in data/audio is fetched
// once and stored at readings/<host><path>, with its source URL and licence
// on the object; a key the bucket already has is skipped, so a stopped run
// just starts again. The word timings stay as they are: the files are the
// same bytes.
//
//   npm run media:mirror-readings               copy what's missing
//   npm run media:mirror-readings -- --dry-run  count what it would copy
//   npm run media:mirror-readings -- --only souer  URLs containing "souer"
//   npm run media:mirror-readings -- --if-on  only while the mirror is on
//
// Settings as media:sync reads them (R2_* in .env). Turn the mirror on with
// NEXT_PUBLIC_READINGS_MIRROR=1 in .env.production once a run reports
// nothing left to copy; until then the readings stream from their sources.
// While it is on, build:main runs it with --if-on before the build and stops
// if any reading can't be copied, so no page asks the host for one it lacks.
// (A copy that fails at play time isn't retried from the source: each player
// has its own error, seek and play handling, and the host being down is
// media-fail-soft's job.)

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { r2 } from "./r2.mjs";
import { ENV_FILES } from "./sync-r2.mjs";

const ROOT = new URL("../../", import.meta.url).pathname;
export const HOSTS = ["openbible.com", "archive.org", "www.archive.org"];
const PREFIX = "readings/";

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

/** The bucket key for a reading URL: readings/<host><path>. */
export function keyFor(url) {
  const u = new URL(url);
  return `${PREFIX}${u.hostname}${decodeURIComponent(u.pathname)}`;
}

/** S3 metadata takes plain ASCII: anything else is dropped. */
export const ascii = (s) => s.replace(/[^\x20-\x7e]/g, "").slice(0, 500);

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
  const have = await bucket.list(PREFIX);
  // Distinct keys: www.archive.org and archive.org stay apart, as the
  // players ask for each by the URL in the data.
  const todo = [...urls].filter(([u]) => !have.has(keyFor(u)));
  console.log(
    `media:mirror-readings: ${urls.size} reading files, ${urls.size - todo.length} already copied, ${todo.length} to copy`,
  );
  if (dry) return;
  let done = 0;
  let failed = 0;
  // Two at a time: these are other people's servers.
  const queue = [...todo];
  await Promise.all(
    [0, 1].map(async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const [url, note] = next;
        try {
          const res = await fetch(url, {
            headers: { "user-agent": "Myrtle media mirror" },
          });
          if (!res.ok) throw new Error(`${res.status}`);
          const type = res.headers.get("content-type") ?? "";
          if (!/audio|octet-stream/.test(type))
            throw new Error(`not audio (${type})`);
          await bucket.put(keyFor(url), Buffer.from(await res.arrayBuffer()), {
            "content-type": "audio/mpeg",
            "cache-control": "public, max-age=2592000",
            "x-amz-meta-source": ascii(url),
            "x-amz-meta-licence": ascii(note || "public domain"),
          });
          done++;
          if (done % 50 === 0)
            console.log(`  ${done} of ${todo.length} copied`);
        } catch (e) {
          failed++;
          console.warn(`  skipped ${url}: ${e.message}`);
        }
      }
    }),
  );
  console.log(
    `media:mirror-readings: copied ${done}${failed ? `, ${failed} failed (run again to retry)` : ", nothing left to copy"}`,
  );
  if (failed) process.exit(1);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(`media:mirror-readings: ${e.message}`);
    process.exit(1);
  });
}
