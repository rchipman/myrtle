#!/usr/bin/env node
/**
 * First-HTML check (seo-content-in-html, 2026-12-18): each page kind serves
 * its real content in the first HTML, as curl sees it, with no script run.
 * The SEO review found every page but home served a loading skeleton in
 * <main>, the content hidden further down and swapped in by an inline $RC()
 * script, so crawlers that run no script (Bing in part, the AI answer
 * engines) read "Loading the books…". For each page in pages.json, plus a
 * few made on first visit rather than at build time, it fails when:
 *   - <main> holds no <h1> (the page's own heading is not in the HTML), or
 *   - <main> opens on a pending Suspense boundary (<!--$?--> before the h1), or
 *   - the page carries a $RC( swap script, or
 *   - its <title> uses a product word a searcher never types ("Deep dive",
 *     "The Path"): titles say what the page is about (idea-opening-lines,
 *     after seo-titles-round-2 took them out).
 * Runs on the production build, on its own port, after check:pages.
 *
 *   npm run check:first-html          after `npm run build`
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const cfg = JSON.parse(readFileSync("scripts/check/pages.json", "utf8"));
const port = cfg.port + 1;
const base = `http://localhost:${port}`;

/** Pages made on first visit (ISR), not built ahead: they render differently. */
const EXTRA = {
  "book list": "/read",
  "chapter, made on visit": "/bible/john/3",
  "key idea, made on visit": "/read/genesis/good-world",
  "place sheet, made on visit": "/glossary/place-babylon",
  "theme sheet": "/glossary/theme-covenant",
  "deep dives": "/deep-dives",
  sources: "/sources",
  "hard stories": "/about/hard-stories",
};
/** Myrtle's own names for its parts, never a searcher's words. Case kept:
 * "on the path to Emmaus" is a story, "The Path" is the product. */
const PRODUCT_WORDS = /\bDeep [Dd]ives?\b|\bThe Path\b/;
/** Pages whose heading is drawn from the reader's own progress, on the client. */
const CLIENT_HEADED = new Set(["/journey", "/journey/settings", "/atlas"]);

if (!existsSync(".next/BUILD_ID")) {
  console.error(
    "check:first-html needs a production build first (npm run build).",
  );
  process.exit(1);
}
const server = spawn("npx", ["next", "start", "-p", String(port)], {
  stdio: "ignore",
  detached: true,
});
const stop = () => {
  try {
    process.kill(-server.pid);
  } catch {}
};
process.on("exit", stop);
for (let i = 0; ; i++) {
  try {
    await fetch(`${base}/favicon.ico`);
    break;
  } catch {
    if (i > 120) throw new Error(`no server on port ${port}`);
    await new Promise((r) => setTimeout(r, 250));
  }
}

const pages = { ...cfg.pages, ...EXTRA };
const problems = [];
for (const [kind, path] of Object.entries(pages)) {
  const res = await fetch(base + path, {
    headers: { "User-Agent": "curl/8.7.1", "Accept-Encoding": "identity" },
  });
  const html = await res.text();
  const open = html.indexOf("<main");
  const close = html.indexOf("</main>", open);
  const main = open >= 0 && close > open ? html.slice(open, close) : "";
  const h1 = main.indexOf("<h1");
  const pendingAt = main.indexOf("<!--$?-->");
  const why = [];
  if (res.status !== 200) why.push(`status ${res.status}`);
  if (!main) why.push("no <main>");
  else if (h1 < 0 && !CLIENT_HEADED.has(path)) why.push("no <h1> in <main>");
  if (pendingAt >= 0 && (h1 < 0 || pendingAt < h1))
    why.push("<main> opens on a pending boundary (a skeleton)");
  if (html.includes("$RC(")) why.push("swaps content in by $RC()");
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/)?.[1] ?? "";
  const word = title.match(PRODUCT_WORDS)?.[0];
  if (word) why.push(`title says "${word}": "${title}"`);
  if (why.length) problems.push(`${kind} (${path}): ${why.join("; ")}`);
}

if (problems.length) {
  console.error(
    `check:first-html: ${problems.length} page(s) not in the first HTML`,
  );
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  `check:first-html: ${Object.keys(pages).length} pages serve their content in the first HTML`,
);
// The server child keeps the event loop alive; exit stops it (the exit hook).
process.exit(0);
