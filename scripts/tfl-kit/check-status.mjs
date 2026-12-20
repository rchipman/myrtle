#!/usr/bin/env node
/**
 * tfl-kit: every TFL project keeps a status page, updated before each merge
 * to main (Rob, 2026-12-13).
 *
 *   (no args)   pre-commit: the status page and its data exist.
 *   --release   pre-push: reads git's pre-push lines on stdin; a push to main
 *               fails when it changes anything but the status data is the
 *               same as on main. Mark what shipped and what is next first.
 * Config: .tfl-kit.json -> status { page, data, main }; without it, passes.
 * Source of truth: ~/Dev/studio/kit. Vendored per repo; don't edit the copy.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const ROOT = git("rev-parse", "--show-toplevel");
const kitFile = join(ROOT, ".tfl-kit.json");
if (!existsSync(kitFile)) {
  console.error("tfl-kit status: no .tfl-kit.json; run node ~/Dev/studio/kit/install.mjs here.");
  process.exit(1);
}
const config = JSON.parse(readFileSync(kitFile, "utf8")).status;
// No status block: the repo's status lives in the studio (status.yaml), which
// the studio's own hooks check. Nothing to do here.
if (!config) process.exit(0);
const main = config.main ?? "main";
const data = [config.data].flat();

if (!process.argv.includes("--release")) {
  const missing = [config.page, ...data].filter(
    (p) => !existsSync(join(ROOT, p)),
  );
  if (missing.length) {
    console.error(
      `tfl-kit status: missing ${missing.join(", ")}. Every TFL project keeps a status page.`,
    );
    process.exit(1);
  }
  process.exit(0);
}

const stdin = existsSync("/dev/stdin") ? readFileSync(0, "utf8") : "";
const ZERO = /^0+$/;
let failed = false;
for (const line of stdin.split("\n").filter(Boolean)) {
  const [, localSha, remoteRef] = line.split(/\s+/);
  if (remoteRef !== `refs/heads/${main}` || ZERO.test(localSha)) continue;
  try {
    git("fetch", "--quiet", "origin", main);
  } catch {
    /* offline: compare with the last fetched main */
  }
  let base;
  try {
    base = git("merge-base", `origin/${main}`, localSha);
  } catch {
    continue; // first push of main: nothing to compare with
  }
  const changed = git("diff", "--name-only", base, localSha);
  if (!changed) continue;
  const touched = git("diff", "--name-only", base, localSha, "--", ...data);
  if (!touched) {
    failed = true;
    console.error(
      `tfl-kit status: this push to ${main} leaves the status page unchanged (${data.join(", ")}).`,
    );
    console.error(
      "Mark what shipped and what comes next, commit, and push again.",
    );
  }
}
process.exit(failed ? 1 : 0);
