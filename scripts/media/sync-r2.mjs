#!/usr/bin/env node
// Uploads public/art and public/audio to the media host's R2 bucket
// (media-to-r2, 2026-12-20), so the site can serve them from
// media.myrtlebible.org instead of Vercel. build:main runs it twice: with
// --new-only before the build, then whole once every release check passes.
//
//   npm run media:sync               upload what is new or changed, purge
//                                    the replaced files from the cache
//   npm run media:sync -- --new-only upload only files the bucket lacks: no
//                                    file a live page uses changes
//   npm run media:sync -- --dry-run  say what it would upload, change nothing
//   npm run media:sync -- --setup    set the bucket's CORS rules and upload,
//                                    even before the host is switched on
//
// A file is uploaded when the bucket lacks it or its MD5 differs from the
// bucket's ETag; a replaced file is purged from Cloudflare's cache by URL.
// Purges still owed (a run that stopped part way) are kept in the data root
// (scripts/art/art-root.mjs) and sent on the next run.
// Nothing is ever deleted from the bucket: an old page still cached
// somewhere may ask for a file this checkout no longer has.
//
// Settings, read as next build reads them (the environment, then
// .env.production.local, .env.local, .env.production, .env); secrets only in
// .env, which git ignores:
//   NEXT_PUBLIC_MEDIA_BASE   the media host; unset means the host is off and,
//                            without --setup, there is nothing to do (exit 0)
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
//   CF_ZONE_ID, CF_API_TOKEN for the cache purge (a purge is skipped, with a
//                            warning, when they are missing)
// Replaced pictures are also cleared from Vercel's resizer, with the Vercel
// CLI's own sign-in.

import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { extname, join, relative } from "node:path";
import { promisify } from "node:util";
import { r2 } from "./r2.mjs";
import { mediaOrigins } from "./origins.mjs";
import { artRoot } from "../art/art-root.mjs";
import { gitEnv } from "../check/media-tracked.mjs";

const ROOT = new URL("../../", import.meta.url).pathname;
const DIRS = ["art", "audio"];
const args = new Set(process.argv.slice(2));
const dry = args.has("--dry-run");
const setup = args.has("--setup");
const newOnly = args.has("--new-only");
/** Next.js's order for a production build: the first file to set a name wins. */
export const ENV_FILES = [
  ".env.production.local",
  ".env.local",
  ".env.production",
  ".env",
];

/**
 * Names aren't content-hashed (an art pass overwrites a picture in place),
 * so a browser keeps a file a day and checks it again after; Cloudflare's
 * edge keeps it until the purge below.
 */
export const CACHE_CONTROL =
  "public, max-age=86400, stale-while-revalidate=604800";

export const TYPES = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".avif": "image/avif",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
  ".wav": "audio/wav",
  ".json": "application/json",
};

/** The site's origins may read the files from script (Web Audio): origins.mjs. */
export function corsXml(origins = mediaOrigins()) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<CORSConfiguration><CORSRule>${origins
    .map((o) => `<AllowedOrigin>${o}</AllowedOrigin>`)
    .join(
      "",
    )}<AllowedMethod>GET</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedHeader>Range</AllowedHeader><ExposeHeader>Content-Length</ExposeHeader><ExposeHeader>Content-Range</ExposeHeader><ExposeHeader>Accept-Ranges</ExposeHeader><MaxAgeSeconds>86400</MaxAgeSeconds></CORSRule></CORSConfiguration>`;
}

/** Every file under public/<dir>, following the links a slim worktree makes. */
export function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".")) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) yield* walk(p);
    else if (s.isFile()) yield p;
  }
}

/**
 * What to upload: local files (key to MD5) against the bucket's (key to
 * ETag). Changed ones are also purged; files only in the bucket stay.
 */
/**
 * The media files on disk that git does not have at HEAD: changed, or not
 * tracked at all (release-2-review-code M4). Other jobs voice and draw in
 * the main checkout, and a slim worktree's folders are links to it, so the
 * sync would send their unfinished takes to the live site. Ignored files
 * count too: slim worktrees put both folders in the shared exclude list.
 */
export function uncommitted(root = ROOT) {
  const linked = DIRS.filter((d) => {
    const p = join(root, "public", d);
    return existsSync(p) && lstatSync(p).isSymbolicLink();
  }).map((d) => `public/${d} (a link to another checkout)`);
  if (linked.length) return linked;
  const git = (...args) =>
    execFileSync(
      "git",
      ["-C", root, ...args, "--", ...DIRS.map((d) => `public/${d}`)],
      {
        // git as run in root, never the GIT_DIR a hook sets (pre-push runs
        // the tests, and a temporary repo's git init once set core.bare on the real one)
        env: gitEnv(),
        encoding: "utf8",
        maxBuffer: 1 << 28,
      },
    )
      .split("\0")
      .filter(Boolean);
  return [
    // (a file deleted here is sent by no one: it doesn't count)
    ...git("diff", "--name-only", "-z", "--diff-filter=d", "HEAD"),
    ...git("ls-files", "--others", "-z"),
  ].filter((f) => TYPES[extname(f).toLowerCase()]);
}

export function plan(local, remote) {
  const added = [];
  const changed = [];
  for (const [key, md5] of local) {
    const etag = remote.get(key);
    if (etag === undefined) added.push(key);
    else if (etag !== md5) changed.push(key);
  }
  const onlyRemote = [...remote.keys()].filter((k) => !local.has(k));
  return { added, changed, onlyRemote };
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) await fn(items[i++]);
    }),
  );
}

/**
 * Purges still owed from an earlier run: keys, kept beside the source art.
 * Resolved after the settings load, since MYRTLE_DATA may be set in .env.
 */
const pendingFile = () => join(artRoot(), "media-purge-pending.json");

/** The owed keys; none when there is no file, and a damaged file stops the run. */
function readPending() {
  const f = pendingFile();
  if (!existsSync(f)) return [];
  return JSON.parse(readFileSync(f, "utf8"));
}

/** Written whole to a temporary file, then renamed, so a stop never truncates it. */
function writePending(keys) {
  const f = pendingFile();
  mkdirSync(artRoot(), { recursive: true });
  writeFileSync(`${f}.tmp`, JSON.stringify([...new Set(keys)].sort(), null, 1));
  renameSync(`${f}.tmp`, f);
}

/**
 * Purge these keys' URLs from Cloudflare's cache. True when done (or there
 * was nothing to do); false when it couldn't, so the keys stay owed.
 */
async function purge(base, keys) {
  const { CF_ZONE_ID: zone, CF_API_TOKEN: token } = process.env;
  if (!keys.length) return true;
  if (!zone || !token) {
    console.warn(
      `media:sync: ${keys.length} replaced files not purged (no CF_ZONE_ID or CF_API_TOKEN); the edge may show the old ones until it checks again. Kept for the next run.`,
    );
    return false;
  }
  // 30 URLs per call is the limit on every plan.
  for (let i = 0; i < keys.length; i += 30) {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${zone}/purge_cache`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          files: keys.slice(i, i + 30).map((k) => `${base}/${k}`),
        }),
      },
    );
    if (!res.ok)
      throw new Error(
        `Cloudflare purge: ${res.status} ${(await res.text()).slice(0, 300)} (the keys are kept for the next run)`,
      );
  }
  return true;
}

/** Vercel keeps resized copies of pictures only, and never resizes an SVG. */
const isResized = (key) => key.startsWith("art/") && !key.endsWith(".svg");

/** @type {(src: string) => Promise<unknown>} */
const vercelDelete = (src) =>
  promisify(execFile)("vercel", [
    ...["cache", "dangerously-delete", "--srcimg", src],
    ...["--project", "myrtle", "--yes"],
  ]);

/**
 * Drop Vercel's resized copies of pictures replaced under the same name: it
 * keeps them 31 days (minimumCacheTTL in next.config.ts). Returns the keys it
 * couldn't clear, still owed; the rest aren't cleared, and billed, again.
 */
export async function dropResized(base, keys, del = vercelDelete) {
  const failed = [];
  for (const key of keys.filter(isResized)) {
    try {
      await del(`${base}/${key}`);
    } catch (e) {
      console.warn(
        `media:sync: Vercel kept its resized copies of ${key}: ${(e.stderr || e.message).trim().slice(-300)}. Kept for the next run.`,
      );
      failed.push(key);
    }
  }
  return failed;
}

async function main() {
  // The environment wins, then the files in Next.js's order.
  for (const f of ENV_FILES) {
    if (existsSync(join(ROOT, f))) process.loadEnvFile(join(ROOT, f));
  }
  // no trailing slash: the purge URLs are base/key (Low 9)
  const base = (process.env.NEXT_PUBLIC_MEDIA_BASE ?? "")
    .trim()
    .replace(/\/+$/, "");
  if (!base && !setup) {
    console.log(
      "media:sync: no media host set (NEXT_PUBLIC_MEDIA_BASE); nothing to upload",
    );
    return;
  }
  // only what git has at HEAD goes up (a dry run says what it would send)
  const loose = uncommitted();
  if (loose.length && !dry) {
    console.error(
      `media:sync stopped: ${loose.length} media files are not as committed. Commit or remove them, or run this from a full checkout:\n  ${loose.slice(0, 10).join("\n  ")}`,
    );
    process.exit(1);
  }
  if (loose.length)
    console.warn(
      `media:sync --dry-run: ${loose.length} media files are not as committed; a real run stops`,
    );
  const local = new Map();
  const files = new Map();
  for (const d of DIRS) {
    for (const p of walk(join(ROOT, "public", d))) {
      const key = relative(join(ROOT, "public"), p).split("\\").join("/");
      const type = TYPES[extname(p).toLowerCase()];
      if (!type) {
        console.warn(`media:sync: skipped ${key} (no known type)`);
        continue;
      }
      local.set(key, createHash("md5").update(readFileSync(p)).digest("hex"));
      files.set(key, { path: p, type });
    }
  }
  const env = process.env;
  const missing = [
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET",
  ].filter((k) => !env[k]);
  if (missing.length) {
    if (dry) {
      console.log(
        `media:sync --dry-run: ${local.size} files under public/${DIRS.join(", public/")}; no bucket to compare (${missing.join(", ")} unset)`,
      );
      return;
    }
    console.error(
      `media:sync: ${base ? `the media host is on (${base}) but ` : ""}${missing.join(", ")} ${missing.length > 1 ? "are" : "is"} unset. Add them to .env (never commit them)${base ? ", or the release would point at files that were never uploaded" : ""}.`,
    );
    process.exit(1);
  }
  const bucket = r2({
    accountId: env.R2_ACCOUNT_ID,
    accessKey: env.R2_ACCESS_KEY_ID,
    secretKey: env.R2_SECRET_ACCESS_KEY,
    bucket: env.R2_BUCKET,
  });
  if (setup && !dry) {
    await bucket.putCors(corsXml());
    console.log("media:sync: CORS rules set");
  }
  const remote = new Map();
  for (const d of DIRS)
    for (const [k, v] of await bucket.list(`${d}/`)) remote.set(k, v);
  const { added, changed, onlyRemote } = plan(local, remote);
  const todo = newOnly ? added : [...added, ...changed];
  console.log(
    `media:sync${newOnly ? " --new-only" : ""}: ${local.size} files, ${added.length} new, ${changed.length} changed${newOnly && changed.length ? " (left for the run after the checks)" : ""}, ${onlyRemote.length} only in the bucket (kept)`,
  );
  if (dry) {
    for (const k of todo.slice(0, 20)) console.log(`  would upload ${k}`);
    if (todo.length > 20) console.log(`  ...and ${todo.length - 20} more`);
    return;
  }
  // Owed before a replacement lands, so a run that stops part way still
  // purges it next time, when its ETag already matches.
  // With the host still off (--setup) they wait until it is on.
  const owed = newOnly ? [] : [...new Set([...readPending(), ...changed])];
  if (changed.length && !newOnly) writePending(owed);
  let done = 0;
  await pool(todo, 8, async (key) => {
    const f = files.get(key);
    await bucket.put(key, readFileSync(f.path), {
      "content-type": f.type,
      "cache-control": CACHE_CONTROL,
    });
    if (++done % 250 === 0) console.log(`  ${done} of ${todo.length}`);
  });
  // Cloudflare first: Vercel's next resize reads the picture from there.
  let left = owed;
  if (owed.length && base && (await purge(base, owed))) {
    left = await dropResized(base, owed);
    writePending(left);
  }
  const purged = owed.length - left.length;
  console.log(
    `media:sync: uploaded ${todo.length}${purged ? `, purged ${purged}` : ""}${left.length ? `, ${left.length} purges still owed` : ""}`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(`media:sync: ${e.message}`);
    process.exit(1);
  });
}
