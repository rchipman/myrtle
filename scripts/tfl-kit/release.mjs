#!/usr/bin/env node
/**
 * tfl-kit release build (kit-honest-results, lifted from Myrtle's build:main):
 * main only moves to a commit whose release checks passed on this machine.
 *
 *   node scripts/tfl-kit/release.mjs              run the steps for HEAD; stamp it on a pass
 *   node scripts/tfl-kit/release.mjs --ci         run the steps directly, no turn, no stamp (CI on main)
 *   node scripts/tfl-kit/release.mjs --pre-push   the pre-push hook: push lines on stdin; a push
 *                                                 to main needs the stamp, dev goes through
 *
 * The steps are .tfl-kit.json "release":
 *
 *   "release": { "product": "attic", "branch": "main", "steps": [
 *     { "label": "deps", "run": "npm run -s check:deps" },
 *     { "label": "tests", "run": "npm run -s check:tests" },
 *     { "label": "export", "run": "npx expo export --platform web" } ] }
 *
 * Each step runs through the machine's heavy turn
 * (~/Dev/studio/kit/heavy.mjs run <product> release:<label> -- sh -c "<run>"),
 * so it waits, saying why each minute, behind a native build, Playwright or a
 * loaded machine instead of running beside them. The stamp is the commit in
 * <git dir>/tfl-kit-release, written only when every step passed on a clean
 * tree (untracked files too; ignore build output), and cleared when a run starts. No steps is "not set up" (exit 3, kit/results.mjs) for a push to main;
 * switch it off with a reason: "off": { "release": "<why>" }.
 *
 * Plain Node, no project imports. Source of truth: ~/Dev/studio/kit. Vendored
 * per repo by install.mjs; don't edit the copy.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { FAIL, NOT_SET_UP, PASS, notSetUp, offReasons } from "./results.mjs";

export const STAMP = "tfl-kit-release";
const ZERO = /^0+$/;

/** Pure: the release block, checked. { product, branch, steps } or { error }. */
export function readRelease(config, repoName) {
  const r = config?.release;
  if (!r) return { product: repoName, branch: "main", steps: [] };
  const steps = Array.isArray(r.steps) ? r.steps : [];
  const bad = steps.find((s) => !s?.label || typeof s.run !== "string" || !s.run.trim());
  if (bad) return { error: `a release step needs a label and a run command: ${JSON.stringify(bad)}` };
  return { product: r.product ?? repoName, branch: r.branch ?? "main", steps };
}

/** Pure: the command for one step: through the heavy turn when there is one, else as it is. */
export function stepCommand(step, { product, heavy }) {
  return heavy ? [process.execPath, [heavy, "run", product, `release:${step.label}`, "--", "sh", "-c", step.run]] : ["sh", ["-c", step.run]];
}

/**
 * Pure: a pre-push verdict. Lines are git's "<local ref> <local sha> <remote
 * ref> <remote sha>". A push to the release branch needs its commit stamped;
 * deletes and other branches go through. { ok, refused: [sha] , toMain }.
 */
export function pushVerdict(text, { branch = "main", stamp = "" }) {
  const refused = [];
  let toMain = false;
  for (const line of String(text).split("\n")) {
    const [, sha, ref] = line.trim().split(/\s+/);
    if (ref !== `refs/heads/${branch}` || !sha || ZERO.test(sha)) continue;
    toMain = true;
    if (sha !== stamp.trim()) refused.push(sha);
  }
  return { ok: !refused.length, refused, toMain };
}

/** The heavy turn's script, when this machine has the studio. */
function heavyPath() {
  const p = join(process.env.STUDIO_HOME ?? join(homedir(), "Dev", "studio"), "kit", "heavy.mjs");
  return existsSync(p) ? p : null;
}

function main(argv) {
  const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
  const root = git("rev-parse", "--show-toplevel");
  const gitDir = resolve(root, git("rev-parse", "--git-dir"));
  let config = {};
  try {
    config = JSON.parse(readFileSync(join(root, ".tfl-kit.json"), "utf8"));
  } catch {}
  const rel = readRelease(config, basename(root));
  if (rel.error) {
    console.error(`release: ${rel.error}`);
    return 2;
  }
  const off = offReasons(root);
  const notSet = () => {
    const r = notSetUp({ name: "release", how: '.tfl-kit.json has no "release" steps (see the header of scripts/tfl-kit/release.mjs).', off });
    (r.to === "out" ? console.log : console.error)(r.line);
    return r.code;
  };
  const stampFile = join(gitDir, STAMP);

  if (argv.includes("--pre-push")) {
    const input = readFileSync(0, "utf8");
    const stamp = existsSync(stampFile) ? readFileSync(stampFile, "utf8") : "";
    const v = pushVerdict(input, { branch: rel.branch, stamp });
    if (!v.toMain) return PASS;
    if (!rel.steps.length) return notSet();
    if (v.ok) return PASS;
    console.error(`pre-push: ${rel.branch} only moves to a commit whose release checks passed here. Run them for ${v.refused[0].slice(0, 12)}:`);
    console.error("  node scripts/tfl-kit/release.mjs   (then push again)");
    return FAIL;
  }

  if (!rel.steps.length) return notSet();
  const ci = argv.includes("--ci");
  const heavy = ci ? null : heavyPath();
  if (!ci) {
    // Untracked files count too: one the steps import would pass here and fail in a checkout of the commit.
    // Clear the stamp first: a dirty tree must not leave an older pass standing for this commit.
    rmSync(stampFile, { force: true });
    const dirty = git("status", "--porcelain");
    if (dirty) {
      console.error("release: commit, stash or ignore your changes first; the stamp names a commit, so the tree must be that commit.");
      console.error(dirty.split("\n").slice(0, 10).map((l) => `  ${l}`).join("\n"));
      return FAIL;
    }
    if (!heavy) console.log("release: no ~/Dev/studio/kit/heavy.mjs here, so the steps run without waiting for a turn.");
  }
  const sha = git("rev-parse", "HEAD");
  for (const step of rel.steps) {
    console.log(`release: ${step.label}`);
    const [cmd, args] = stepCommand(step, { product: rel.product, heavy });
    const r = spawnSync(cmd, args, { cwd: root, stdio: "inherit" });
    if (r.status !== 0) {
      console.error(`release: ${step.label} failed (exit ${r.status ?? r.signal}); nothing stamped.`);
      return r.status === NOT_SET_UP ? NOT_SET_UP : FAIL;
    }
  }
  if (ci) {
    console.log(`release: every step passed for ${sha.slice(0, 12)}`);
    return PASS;
  }
  if (git("rev-parse", "HEAD") !== sha || git("status", "--porcelain")) {
    console.error("release: the tree changed while the steps ran; nothing stamped. Commit what changed and run it again.");
    return FAIL;
  }
  writeFileSync(stampFile, `${sha}\n`);
  console.log(`release: passed for ${git("log", "-1", "--format=%h %s", sha)}; ${rel.branch} may move to it.`);
  return PASS;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) process.exit(main(process.argv.slice(2)));
