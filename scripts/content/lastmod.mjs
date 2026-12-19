#!/usr/bin/env node
/**
 * The content files' dates (seo-sitemap-split, 2026-12-18): each content
 * file's last commit day, written to data/lastmod.json for the sitemap and
 * dateModified, and its first commit day, written to data/published.json for
 * datePublished (seo-titles-round-2). Vercel builds from a shallow clone, so
 * the build can't ask git itself; build:main runs this on the full history
 * before main moves and commits the files when they changed.
 *
 *   node scripts/content/lastmod.mjs          write both files
 *   node scripts/content/lastmod.mjs --check  exit 1 if either would change
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const log = execFileSync(
  "git",
  ["log", "--format=%x00%cs", "--name-only", "--no-renames", "--", "content"],
  { encoding: "utf8", maxBuffer: 1 << 30 },
);
/**
 * Newest commit first, so a file's first sighting is its last change and
 * its last sighting its first commit.
 */
const last = {};
const first = {};
for (const block of log.split("\0")) {
  const [day, ...files] = block.split("\n").filter(Boolean);
  if (!day) continue;
  for (const f of files) {
    if (!f.endsWith(".json") || !existsSync(f)) continue;
    if (!(f in last)) last[f] = day;
    first[f] = day;
  }
}

const text = (dates) =>
  `${JSON.stringify(
    Object.fromEntries(
      Object.keys(dates)
        .sort()
        .map((f) => [f, dates[f]]),
    ),
    null,
    0,
  ).replace(/","/g, '",\n"')}\n`;

const outs = [
  ["data/lastmod.json", text(last)],
  ["data/published.json", text(first)],
];
const check = process.argv.includes("--check");
let stale = false;
for (const [out, body] of outs) {
  const before = existsSync(out) ? readFileSync(out, "utf8") : "";
  if (before === body) {
    if (!check)
      console.log(
        `${out}: ${Object.keys(last).length} content files dated, unchanged`,
      );
    continue;
  }
  if (check) {
    console.error(
      `${out} is out of date: run node scripts/content/lastmod.mjs`,
    );
    stale = true;
  } else {
    writeFileSync(out, body);
    console.log(`${out}: ${Object.keys(last).length} content files dated`);
  }
}
if (stale) process.exit(1);
