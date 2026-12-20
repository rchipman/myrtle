#!/usr/bin/env node
/**
 * tfl-kit: tech docs stay current (tech-docs-in-hub, Rob 2026-12-14).
 *
 * Each page in docs/tech/ names the source files it explains, in backticks
 * (`src/lib/sync.ts`, or a folder like `src/lib/sync/`). A commit that changes
 * a named file without touching the page that names it fails, unless its
 * message has a line saying why the page needs no change:
 *
 *   docs: no change, the rename doesn't alter what the page says
 *
 * A repo with no page there (a README alone doesn't count) is "not set up"
 * (exit 3, kit/results.mjs), never a pass: write a page, or switch the check
 * off in .tfl-kit.json with a reason ("off": { "check:tech-docs": "<why>" }).
 *
 * Runs as a commit-msg hook (it needs the message):
 *   node scripts/tfl-kit/check-tech-docs.mjs "$1"
 * Source of truth: ~/Dev/studio/kit. Vendored per repo; don't edit the copy.
 */
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import { exitNotSetUp } from "./results.mjs";

export const DIR = "docs/tech";
const SKIP = /^(README|index)\.md$/i;
export const EXCUSE = /^docs: no change\b/im;

/** The repo paths a page names: backticked tokens that look like paths and exist. */
export function named(text, exists) {
  const out = new Set();
  for (const m of String(text).matchAll(/`([^`\s]+)`/g)) {
    const t = m[1].replace(/^\.\//, "");
    if (!/[/.]/.test(t) || /^(https?:|~|\/)/.test(t) || t.includes("..")) continue;
    if (exists(t.replace(/\/$/, ""))) out.add(t);
  }
  return [...out];
}

const covers = (name, file) => (name.endsWith("/") ? file.startsWith(name) : file === name || file.startsWith(`${name}/`));

/**
 * The pages a commit leaves behind: each page that names a changed file the
 * commit doesn't touch, with those files. Empty when the message says why.
 */
export function stale({ pages, staged, message = "", exists }) {
  if (EXCUSE.test(message)) return [];
  const changed = new Set(staged);
  const out = [];
  for (const [page, text] of Object.entries(pages)) {
    if (changed.has(page)) continue;
    const names = named(text, exists);
    const files = staged.filter((f) => f !== page && names.some((n) => covers(n, f)));
    if (files.length) out.push({ page, files });
  }
  return out;
}

/**
 * New hand-written status docs (docs-split, docs/where-docs-live.md in the
 * studio): status lives only in status.yaml, so a commit that adds a
 * PROGRESS, STATUS, current-state or roadmap page outside docs/archive/ is
 * warned. A warning, not a refusal: a plan for a feature may be named so.
 */
export const STATUS_LIKE = /(^|\/)(progress|status|current-state|roadmap)([-_.][^/]*)?\.md$/i;
export const statusLike = (added) => added.filter((f) => STATUS_LIKE.test(f) && !/(^|\/)archive\//.test(f));

/** The docs/tech pages in a repo, by path. */
export function pages(root) {
  const dir = join(root, DIR);
  if (!existsSync(dir)) return {};
  return Object.fromEntries(
    readdirSync(dir)
      .filter((f) => f.endsWith(".md") && !SKIP.test(f))
      .map((f) => [`${DIR}/${f}`, readFileSync(join(dir, f), "utf8")]),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
  const root = git("rev-parse", "--show-toplevel");
  const msgFile = process.argv[2];
  const message = msgFile && existsSync(msgFile) ? readFileSync(msgFile, "utf8").replace(/^#.*$/gm, "") : "";
  const staged = git("diff", "--cached", "--name-only", "--diff-filter=ACMRD").split("\n").filter(Boolean);
  const added = git("diff", "--cached", "--name-only", "--diff-filter=A").split("\n").filter(Boolean);
  for (const f of statusLike(added))
    console.error(`tfl-kit docs: ${f} looks like a hand-written status page. Status lives in the studio's status.yaml (the hub's Roadmap is made from it); see ~/Dev/studio/docs/where-docs-live.md. Committing anyway.`);
  const all = pages(root);
  if (!Object.keys(all).length) exitNotSetUp(root, "check:tech-docs", `${DIR}/ has no page naming source files (a README alone doesn't count).`);
  const left = stale({ pages: all, staged, message, exists: (p) => existsSync(join(root, p)) || staged.includes(p) });  // a deleted file still counts
  if (left.length) {
    console.error("tfl-kit tech docs: this commit changes files a tech page explains, without the page:");
    for (const { page, files } of left) console.error(`  ${page} names ${files.join(", ")}`);
    console.error('Update the page in this commit, or add a line to the message saying why it needs no change:\n  docs: no change, <why>');
    process.exit(1);
  }
}
