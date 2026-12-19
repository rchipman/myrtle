// Where Myrtle's source art lives (art-out-of-git, Rob 2026-12-15): new
// reference, scene and candidate images go to the data root, not git. The
// paths in prompts.json, portraits.json and scenes.json still say docs/art/...;
// artPath() finds each one on the data root first, then in the repo, where the
// art committed before the move stays. scripts/art/manifest.mjs lists the data
// root's files in scripts/art/data-manifest.json, which is in git.
//
// The data root is $MYRTLE_DATA, else ~/Library/Application Support/myrtle.
// Its art/ folder mirrors docs/art/: docs/art/reference/x.png is art/reference/x.png.
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The repo this script sits in (scripts/art/ is two levels down). */
export const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

const PREFIX = "docs/art/";

/** @typedef {Record<string, string | undefined>} Env */

/**
 * The data root: $MYRTLE_DATA, else ~/Library/Application Support/myrtle.
 * @param {Env} [env]
 */
export function artRoot(env = process.env) {
  return env.MYRTLE_DATA
    ? path.resolve(env.MYRTLE_DATA)
    : path.join(os.homedir(), "Library", "Application Support", "myrtle");
}

/**
 * The data root's art folder, the mirror of docs/art/.
 * @param {Env} [env]
 */
export function artDir(env = process.env) {
  return path.join(artRoot(env), "art");
}

/**
 * Where new candidates are written: the data root, never git.
 * @param {Env} [env]
 */
export function candidatesDir(env = process.env) {
  return path.join(artDir(env), "candidates");
}

/**
 * A docs/art/ path's place on the data root, or null for any other path.
 * @param {string} p
 * @param {Env} [env]
 */
export function dataPath(p, env = process.env) {
  const rel = String(p).replace(/^\.\//, "");
  if (!rel.startsWith(PREFIX)) return null;
  return path.join(artDir(env), rel.slice(PREFIX.length));
}

/**
 * The file to read for a repo-relative art path: the data root's copy when
 * there is one, else the repo's. Absolute paths pass through.

 * @param {string} p
 * @param {Env} [env]
 * @param {string} [root]
 */
export function artPath(p, env = process.env, root = repoRoot) {
  if (path.isAbsolute(p)) return p;
  const data = dataPath(p, env);
  if (data && existsSync(data)) return data;
  return path.join(root, p);
}
