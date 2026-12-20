#!/usr/bin/env node
// Uploads public/art and public/audio to the media host's R2 bucket
// (media-to-r2, 2026-12-20), so the site can serve them from
// media.myrtlebible.org instead of Vercel. Run by build:main before the
// build; safe to run any time.
//
//   npm run media:sync              upload what is new or changed
//   npm run media:sync -- --dry-run say what it would upload, change nothing
//   npm run media:sync -- --setup   also set the bucket's CORS rules (once)
//
// A file is uploaded when the bucket lacks it or its MD5 differs from the
// bucket's ETag; a replaced file is purged from Cloudflare's cache by URL.
// Nothing is ever deleted from the bucket: an old page still cached
// somewhere may ask for a file this checkout no longer has.
//
// Settings (from the environment, then .env, then .env.production; secrets
// only in .env, which git ignores):
//   NEXT_PUBLIC_MEDIA_BASE   the media host; unset means the host is off and
//                            there is nothing to do (exit 0)
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET
//   CF_ZONE_ID, CF_API_TOKEN for the cache purge (a purge is skipped, with a
//                            warning, when they are missing)

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { r2 } from "./r2.mjs";

const ROOT = new URL("../../", import.meta.url).pathname;
const DIRS = ["art", "audio"];
const args = new Set(process.argv.slice(2));
const dry = args.has("--dry-run");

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

/** The site's origins allowed to read the files from script (Web Audio). */
export const CORS_ORIGINS = [
  "https://myrtlebible.org",
  "https://www.myrtlebible.org",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

export function corsXml(origins = CORS_ORIGINS) {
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

async function purge(urls) {
  const { CF_ZONE_ID: zone, CF_API_TOKEN: token } = process.env;
  if (!urls.length) return;
  if (!zone || !token) {
    console.warn(
      `media:sync: ${urls.length} replaced files not purged (no CF_ZONE_ID or CF_API_TOKEN); browsers and the edge may show the old ones for a day`,
    );
    return;
  }
  // 30 URLs per call is the limit on every plan.
  for (let i = 0; i < urls.length; i += 30) {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${zone}/purge_cache`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ files: urls.slice(i, i + 30) }),
      },
    );
    if (!res.ok)
      throw new Error(
        `Cloudflare purge: ${res.status} ${(await res.text()).slice(0, 300)}`,
      );
  }
}

async function main() {
  // The environment wins; then .env (secrets), then .env.production (the
  // committed host), as next build reads them.
  for (const f of [".env", ".env.production"]) {
    if (existsSync(join(ROOT, f))) process.loadEnvFile(join(ROOT, f));
  }
  const base = (process.env.NEXT_PUBLIC_MEDIA_BASE ?? "").trim();
  if (!base) {
    console.log(
      "media:sync: no media host set (NEXT_PUBLIC_MEDIA_BASE); nothing to upload",
    );
    return;
  }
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
      `media:sync: the media host is on (${base}) but ${missing.join(", ")} ${missing.length > 1 ? "are" : "is"} unset. Add them to .env (never commit them), or the release would point at files that were never uploaded.`,
    );
    process.exit(1);
  }
  const bucket = r2({
    accountId: env.R2_ACCOUNT_ID,
    accessKey: env.R2_ACCESS_KEY_ID,
    secretKey: env.R2_SECRET_ACCESS_KEY,
    bucket: env.R2_BUCKET,
  });
  if (args.has("--setup") && !dry) {
    await bucket.putCors(corsXml());
    console.log("media:sync: CORS rules set");
  }
  const remote = new Map();
  for (const d of DIRS)
    for (const [k, v] of await bucket.list(`${d}/`)) remote.set(k, v);
  const { added, changed, onlyRemote } = plan(local, remote);
  const todo = [...added, ...changed];
  console.log(
    `media:sync: ${local.size} files, ${added.length} new, ${changed.length} changed, ${onlyRemote.length} only in the bucket (kept)`,
  );
  if (dry) {
    for (const k of todo.slice(0, 20)) console.log(`  would upload ${k}`);
    if (todo.length > 20) console.log(`  ...and ${todo.length - 20} more`);
    return;
  }
  let done = 0;
  await pool(todo, 8, async (key) => {
    const f = files.get(key);
    await bucket.put(key, readFileSync(f.path), {
      "content-type": f.type,
      "cache-control": CACHE_CONTROL,
    });
    if (++done % 250 === 0) console.log(`  ${done} of ${todo.length}`);
  });
  await purge(changed.map((k) => `${base}/${k}`));
  console.log(`media:sync: uploaded ${todo.length}, purged ${changed.length}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(`media:sync: ${e.message}`);
    process.exit(1);
  });
}
