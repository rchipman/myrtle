#!/usr/bin/env node
/**
 * Each narrator clip's version is its audio's own bytes (release-2-review-code,
 * M3). The player asks for `<src>?v=<v>`, so a clip voiced again with the same
 * words, a tail trimmed or a name re-said, is a new URL: the edge and a
 * returning browser never serve the old take beside the new word timings,
 * and no purge is needed. `v` is the start of git's blob id for the file,
 * so the index can be checked without reading any audio.
 *
 *   node scripts/audio/clip-versions.mjs            stamp every manifest from the files
 *   node scripts/audio/clip-versions.mjs --check    the files on disk agree
 *   node scripts/audio/clip-versions.mjs --staged   what is staged agrees (pre-commit)
 *   node scripts/audio/clip-versions.mjs --from-index   stamp from the index's
 *     blob ids, not the files (a slim worktree's audio is another checkout's)
 *
 * narrate.mjs, clip-tails.mjs and align-narration.py's trims stamp the
 * manifests they write.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const DIR = "data/audio/narration";
const LEN = 12;

/** git's blob id for these bytes (as `git hash-object` gives it). */
export function blobId(bytes) {
  return createHash("sha1")
    .update(`blob ${bytes.length}\0`)
    .update(bytes)
    .digest("hex");
}

const fileOf = (src) => path.join("public", src);

const onDisk = (f) => (existsSync(f) ? blobId(readFileSync(f)) : undefined);

/** Sets `v` on each clip whose file is found; returns how many changed. */
export function stamp(manifest, idOf = onDisk) {
  let changed = 0;
  for (const c of Object.values(manifest ?? {})) {
    const id = idOf(fileOf(c.src));
    if (!id) continue;
    const v = id.slice(0, LEN);
    if (c.v !== v) {
      c.v = v;
      changed++;
    }
  }
  return changed;
}

const manifests = () =>
  readdirSync(DIR)
    .filter((f) => f.endsWith(".json") && !f.endsWith(".words.json"))
    .map((f) => path.join(DIR, f));

/** The clips whose `v` is not their file's, as `file: key` lines. */
export function stale(file, manifest, idOf) {
  const out = [];
  for (const [key, c] of Object.entries(manifest)) {
    const id = idOf(fileOf(c.src));
    if (id && c.v !== id.slice(0, LEN)) out.push(`${file}: ${key}`);
  }
  return out;
}

/** The index's blob id of each clip file. */
function indexIds() {
  const ids = new Map();
  const out = execFileSync(
    "git",
    ["ls-files", "-s", "-z", "--", "public/audio"],
    { encoding: "utf8", maxBuffer: 1 << 28 },
  );
  for (const line of out.split("\0").filter(Boolean)) {
    const [meta, file] = line.split("\t");
    ids.set(file, meta.split(" ")[1]);
  }
  return (f) => ids.get(f);
}

function main(args) {
  const staged = args.includes("--staged");
  const check = staged || args.includes("--check");
  if (!check) {
    const idOf = args.includes("--from-index") ? indexIds() : onDisk;
    for (const f of manifests()) {
      const m = JSON.parse(readFileSync(f, "utf8"));
      const n = stamp(m, idOf);
      if (n) writeFileSync(f, JSON.stringify(m, null, 1) + "\n");
      if (n) console.log(`${f}: ${n} clip versions set`);
    }
    return 0;
  }
  let idOf = onDisk;
  let read = (f) => readFileSync(f, "utf8");
  if (staged) {
    // the index's own blob ids, and its copy of each manifest
    idOf = indexIds();
    read = (f) => {
      try {
        return execFileSync("git", ["show", `:${f}`], {
          encoding: "utf8",
          maxBuffer: 1 << 28,
        });
      } catch {
        return null;
      }
    };
  }
  const bad = [];
  for (const f of manifests()) {
    const text = read(f);
    if (text) bad.push(...stale(f, JSON.parse(text), idOf));
  }
  if (!bad.length) return 0;
  console.error(
    `clip-versions: ${bad.length} clips' version is not their audio's (a new take keeps its old URL).`,
  );
  console.error(
    `Run node scripts/audio/clip-versions.mjs and stage the manifests. First few:\n  ${bad.slice(0, 8).join("\n  ")}`,
  );
  return 1;
}

if (import.meta.url === `file://${process.argv[1]}`)
  process.exit(main(process.argv.slice(2)));
