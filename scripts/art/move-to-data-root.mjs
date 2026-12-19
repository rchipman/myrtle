#!/usr/bin/env node
// Move the art git doesn't track from a checkout's docs/art/ to the data root
// (art-out-of-git). Run once in the main checkout, where the untracked
// candidates live; files git tracks stay where they are.
//
//   node scripts/art/move-to-data-root.mjs          list what would move
//   node scripts/art/move-to-data-root.mjs --go     move it (copy, compare, then delete)
//
// A file already on the data root with the same bytes is only deleted here; one
// with different bytes is left in both places and reported.
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
} from "node:fs";
import path from "node:path";
import { dataPath, artDir, repoRoot } from "./art-root.mjs";
import { dataFiles } from "./manifest.mjs";

const go = process.argv.includes("--go");
const tracked = new Set(
  execFileSync("git", ["ls-files", "-z", "docs/art"], {
    cwd: repoRoot,
    encoding: "utf8",
  })
    .split("\0")
    .filter(Boolean),
);
// dataFiles leaves unnamed candidates out of the manifest; here they are the bulk.
const all = [
  ...dataFiles(path.join(repoRoot, "docs/art")),
  ...dataFiles(path.join(repoRoot, "docs/art/candidates")).map((p) =>
    p.replace("docs/art/", "docs/art/candidates/"),
  ),
]
  .filter((p, i, a) => a.indexOf(p) === i)
  .filter((p) => !tracked.has(p));

let moved = 0;
let clash = 0;
for (const p of all) {
  const from = path.join(repoRoot, p);
  const to = dataPath(p);
  if (!go) {
    console.log(`${p} -> ${to}`);
    continue;
  }
  mkdirSync(path.dirname(to), { recursive: true });
  if (existsSync(to) && !readFileSync(to).equals(readFileSync(from))) {
    console.error(`${p}: a different file is already at ${to}; left both`);
    clash++;
    continue;
  }
  if (!existsSync(to)) copyFileSync(from, to);
  if (!readFileSync(to).equals(readFileSync(from)))
    throw new Error(`${p}: copy differs, stopping`);
  unlinkSync(from);
  moved++;
}
console.log(
  go
    ? `moved ${moved} files to ${artDir()}${clash ? `, ${clash} left (see above)` : ""}`
    : `${all.length} untracked files would move to ${artDir()}; --go to move`,
);
