#!/usr/bin/env node
/**
 * tfl-kit: docs stay in step (how-it-works-in-step, Rob 2026-12-15).
 *
 * A repo lists rules in tfl-kit/in-step.json (or scripts/tfl-kit/in-step.json):
 *
 *   { "rules": [
 *     { "name": "lanes", "when": ["lanes/*.md", "hub/lanes.mjs"],
 *       "need": ["hub/how.mjs"], "excuse": "How it works",
 *       "why": "How it works describes the lanes", "check": "hub/check-how.mjs" }
 *   ] }
 *
 * A commit that changes a file matching `when` without changing every file in
 * `need` fails, unless its message has a line saying why nothing needs to change:
 *
 *   How it works: unchanged, a wording fix
 *
 * (the label is the rule's `excuse`, default "in-step"). A rule may also name a
 * `check` script (repo-relative, run with node): a non-zero exit fails the commit
 * whatever changed, and its output is shown. Globs: `*` stays in a folder, `**`
 * crosses folders, in `when` and `need` alike (a `need` glob is met by any
 * changed file it matches).
 *
 * No rules file, or one with no rules, is "not set up" (exit 3, kit/results.mjs),
 * never a pass: set rules up, or switch the check off in .tfl-kit.json with a
 * reason ("off": { "check:in-step": "<why>" }).
 *
 * Runs as a commit-msg hook (it needs the message):
 *   node scripts/tfl-kit/check-in-step.mjs "$1"
 * Also: npm run check:in-step (no message; checks the staged files, or the last
 * commit when nothing is staged). Source of truth: ~/Dev/studio/kit. Vendored
 * per repo; don't edit the copy.
 */
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { exitNotSetUp } from "./results.mjs";

export const CONFIGS = ["tfl-kit/in-step.json", "scripts/tfl-kit/in-step.json"];

/** A glob as a regex: ** crosses folders, * and ? stay in one. */
export function globRe(g) {
  let s = "";
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === "*" && g[i + 1] === "*") {
      s += ".*";
      i++;
      if (g[i + 1] === "/") i++;
    } else if (c === "*") s += "[^/]*";
    else if (c === "?") s += "[^/]";
    else s += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${s}$`);
}
const matches = (globs, file) => globs.some((g) => globRe(g).test(file));

const excuseRe = (rule) =>
  new RegExp(`^${(rule.excuse || "in-step").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: unchanged\\b`, "im");

/**
 * The rules a commit breaks: each rule whose `when` files changed while a `need`
 * file didn't, unless the message excuses it.
 */
export function broken({ rules, staged, message = "" }) {
  const changed = new Set(staged);
  const out = [];
  for (const rule of rules) {
    const files = staged.filter((f) => matches(rule.when || [], f));
    if (!files.length) continue;
    const missing = (rule.need || []).filter((n) => !changed.has(n) && !staged.some((f) => globRe(n).test(f)));
    if (!missing.length || excuseRe(rule).test(message)) continue;
    out.push({ rule, files, missing });
  }
  return out;
}

/** The rules file of a repo, or null. */
export function loadRules(root) {
  for (const c of CONFIGS) {
    const p = join(root, c);
    if (existsSync(p)) return JSON.parse(readFileSync(p, "utf8")).rules ?? [];
  }
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
  const root = git("rev-parse", "--show-toplevel");
  const rules = loadRules(root);
  if (!rules?.length)
    exitNotSetUp(root, "check:in-step", rules === null ? "There is no tfl-kit/in-step.json." : "tfl-kit/in-step.json has no rules.");
  const msgFile = process.argv[2];
  const message = msgFile && existsSync(msgFile) ? readFileSync(msgFile, "utf8").replace(/^#.*$/gm, "") : "";
  let staged = git("diff", "--cached", "--name-only", "--diff-filter=ACMRD").split("\n").filter(Boolean);
  if (!staged.length && !msgFile) {
    try {
      staged = git("show", "--name-only", "--format=", "HEAD").split("\n").filter(Boolean);
    } catch {}
  }
  let failed = false;
  for (const { rule, files, missing } of broken({ rules, staged, message })) {
    failed = true;
    console.error(`tfl-kit in-step (${rule.name}): this commit changes ${files.join(", ")} without ${missing.join(", ")}.`);
    if (rule.why) console.error(`  ${rule.why}`);
    console.error(`  Update ${missing.join(", ")} in this commit, or add a line to the message saying why it needs no change:\n    ${rule.excuse || "in-step"}: unchanged, <why>`);
  }
  for (const rule of rules.filter((r) => r.check)) {
    const r = spawnSync("node", [join(root, rule.check)], { cwd: root, encoding: "utf8" });
    if (r.status !== 0) {
      failed = true;
      console.error(`tfl-kit in-step (${rule.name}): ${rule.check} failed:\n${(r.stdout + r.stderr).trim()}`);
    }
  }
  if (failed) process.exit(1);
  console.log(`check:in-step: ${rules.length} rule(s), in step.`);
}
