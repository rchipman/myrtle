#!/usr/bin/env node
// The data root's art, listed in git (art-out-of-git).
//
//   node scripts/art/manifest.mjs           write scripts/art/data-manifest.json:
//                                           each file under <data root>/art (path as
//                                           docs/art/..., bytes, sha256); candidates left
//                                           out unless the JSON files below name them
//   node scripts/art/manifest.mjs --check   fail when a docs/art path that prompts.json,
//                                           portraits.json or scenes.json names is on
//                                           neither the data root nor in the repo, or
//                                           when the manifest and the data root differ
//
// The data root is scripts/art/art-root.mjs's artRoot() ($MYRTLE_DATA to override).
import { createHash } from "node:crypto";
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { artDir, artPath, repoRoot } from "./art-root.mjs";

export const MANIFEST = "scripts/art/data-manifest.json";
/** The JSON files whose strings name source art. */
export const NAMERS = [
  "scripts/art/prompts.json",
  "content/art/portraits.json",
  "content/art/scenes.json",
];

/** Every string anywhere in a JSON value that is a docs/art/ path. */
export function namedArtPaths(value, out = new Set()) {
  if (typeof value === "string") {
    if (value.startsWith("docs/art/")) out.add(value);
  } else if (Array.isArray(value)) {
    for (const v of value) namedArtPaths(v, out);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value)) namedArtPaths(v, out);
  }
  return out;
}

/**
 * Files under dir as docs/art/... paths, sorted. Dotfiles are left out, and
 * candidates too, unless named (prompts.json uses a few as references).
 */
export function dataFiles(dir, named = new Set()) {
  if (!existsSync(dir)) return [];
  const out = [];
  const walk = (d, rel) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith(".")) continue;
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(d, e.name), r);
      else if (
        e.isFile() &&
        (!r.startsWith("candidates/") || named.has(`docs/art/${r}`))
      )
        out.push(r);
    }
  };
  walk(dir, "");
  return out.sort().map((r) => `docs/art/${r}`);
}

/** @param {string} file */
const sha256 = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");

/**
 * The manifest of the data root's art.
 * @param {Record<string, string | undefined>} [env]
 * @param {Set<string>} [named]
 */
export function buildManifest(env = process.env, named = new Set()) {
  const dir = artDir(env);
  return {
    note: "Source art on the data root (scripts/art/art-root.mjs), not in git. Written by scripts/art/manifest.mjs.",
    files: dataFiles(dir, named).map((p) => {
      const abs = path.join(dir, p.slice("docs/art/".length));
      return { path: p, bytes: statSync(abs).size, sha256: sha256(abs) };
    }),
  };
}

/**
 * Problems: named paths found nowhere, and manifest entries that the data
 * root lacks or holds with other contents, and data-root files the manifest lacks.
 * @param {{ named: Set<string>, manifest: { files: { path: string, bytes: number, sha256: string }[] }, env?: Record<string, string | undefined>, root?: string }} args
 */
export function check({ named, manifest, env = process.env, root = repoRoot }) {
  const errors = [];
  for (const p of [...named].sort())
    if (!existsSync(artPath(p, env, root)))
      errors.push(`${p}: on neither the data root nor in the repo`);
  const dir = artDir(env);
  const listed = new Map((manifest?.files ?? []).map((f) => [f.path, f]));
  for (const p of dataFiles(dir, named)) {
    const f = listed.get(p);
    if (!f) errors.push(`${p}: on the data root, missing from ${MANIFEST}`);
    else if (
      statSync(path.join(dir, p.slice(9))).size !== f.bytes ||
      sha256(path.join(dir, p.slice(9))) !== f.sha256
    )
      errors.push(`${p}: its contents differ from ${MANIFEST}`);
    listed.delete(p);
  }
  for (const p of listed.keys())
    errors.push(`${p}: in ${MANIFEST}, missing from the data root (${dir})`);
  return errors;
}

function readJson(rel) {
  return JSON.parse(readFileSync(path.join(repoRoot, rel), "utf8"));
}

/** Every docs/art path the three JSON files name. */
export function namedInRepo() {
  const named = new Set();
  for (const rel of NAMERS) namedArtPaths(readJson(rel), named);
  return named;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = path.join(repoRoot, MANIFEST);
  if (process.argv.includes("--check")) {
    const named = namedInRepo();
    const manifest = existsSync(file) ? readJson(MANIFEST) : { files: [] };
    const errors = check({ named, manifest });
    for (const e of errors) console.error(e);
    if (errors.length) {
      console.error(
        `art manifest: ${errors.length} problem(s). Data root: ${artDir()}`,
      );
      process.exit(1);
    }
    console.log(
      `art manifest: ${named.size} named paths resolve; ${manifest.files.length} data-root files listed`,
    );
  } else {
    const m = buildManifest(process.env, namedInRepo());
    writeFileSync(file, JSON.stringify(m, null, 2) + "\n");
    console.log(`wrote ${MANIFEST}: ${m.files.length} files from ${artDir()}`);
  }
}
