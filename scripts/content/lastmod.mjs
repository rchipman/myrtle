#!/usr/bin/env node
/**
 * The sitemap's dates (seo-sitemap-split, 2026-12-18): each content file's
 * last commit day, written to data/lastmod.json for src/lib/sitemap.ts.
 * Vercel builds from a shallow clone, so the build can't ask git itself;
 * build:main runs this on the full history before main moves and commits the
 * file when it changed.
 *
 *   node scripts/content/lastmod.mjs          write data/lastmod.json
 *   node scripts/content/lastmod.mjs --check  exit 1 if it would change
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const OUT = "data/lastmod.json";
const log = execFileSync(
  "git",
  ["log", "--format=%x00%cs", "--name-only", "--no-renames", "--", "content"],
  { encoding: "utf8", maxBuffer: 1 << 30 },
);
/** Newest commit first, so a file's first sighting is its last change. */
const dates = {};
for (const block of log.split("\0")) {
  const [day, ...files] = block.split("\n").filter(Boolean);
  if (!day) continue;
  for (const f of files)
    if (f.endsWith(".json") && !(f in dates) && existsSync(f)) dates[f] = day;
}
const sorted = Object.fromEntries(
  Object.keys(dates)
    .sort()
    .map((f) => [f, dates[f]]),
);
const text = `${JSON.stringify(sorted, null, 0).replace(/","/g, '",\n"')}\n`;
const before = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
if (process.argv.includes("--check")) {
  if (before !== text) {
    console.error(
      `${OUT} is out of date: run node scripts/content/lastmod.mjs`,
    );
    process.exit(1);
  }
  process.exit(0);
}
if (before !== text) writeFileSync(OUT, text);
console.log(
  `${OUT}: ${Object.keys(sorted).length} content files dated${before === text ? ", unchanged" : ""}`,
);
