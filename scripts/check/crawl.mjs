#!/usr/bin/env node
/**
 * The link and console crawl (link-crawl; docs/plans/seo-and-launch.md, "A crawl
 * check"): every page the sitemap lists, on a running server.
 *
 *   1. Each sitemap page answers 200 and has exactly one h1.
 *   2. Every internal link and picture those pages name (href="/…", src="/…")
 *      answers 200 (after redirects). A broken one lists the pages that name it.
 *   3. Each page, opened in one browser tab, logs no console error, throws no
 *      page error and has no same-site request fail; its h1 is counted again
 *      in the rendered page, so a heading drawn in the browser counts.
 *
 *   npm run build, then npx next start -p 3109, then
 *   npm run check:crawl -- --base http://localhost:3109 [--json out.json]
 *        [--only /read] [--limit 50] [--no-console]
 *
 * Exits 1 on any problem. Plain Node with Playwright, no project imports.
 * One tab, pages one at a time in the browser pass; the fetch passes run 6 at once.
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i < 0 ? d : args[i + 1];
};
const base = opt("--base", "http://localhost:3109").replace(/\/$/, "");
const only = opt("--only");
const limit = Number(opt("--limit", 0));
const json = opt("--json");
const consolePass = !args.includes("--no-console");

const t0 = Date.now();
const secs = () => `${Math.round((Date.now() - t0) / 1000)}s`;

/** Runs fn over items, n at a time, in order of start. */
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

async function get(path, method = "GET") {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(base + path, {
        method,
        redirect: "follow",
        signal: AbortSignal.timeout(60_000),
      });
      return { status: r.status, body: method === "GET" ? await r.text() : "" };
    } catch (e) {
      if (attempt) return { status: 0, body: "", error: e.message };
    }
  }
}

// The sitemap's own host is the live site; crawl the same paths here.
// /sitemap.xml is an index of one sitemap per page kind (seo-sitemap-split).
const locs = (xml) =>
  [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
async function sitemap(path) {
  const r = await get(path);
  if (r.status !== 200 || !/<(urlset|sitemapindex)/.test(r.body))
    throw new Error(
      `${base}${path}: ${r.status} ${r.error ?? "not a sitemap"}`,
    );
  return r.body;
}
const index = await sitemap("/sitemap.xml");
let pages = index.includes("<sitemapindex")
  ? (
      await Promise.all(
        locs(index).map(async (p) => {
          const found = locs(await sitemap(p));
          if (!found.length) throw new Error(`no pages in ${base}${p}`);
          return found;
        }),
      )
    ).flat()
  : locs(index);
if (!pages.length) throw new Error(`no pages in ${base}/sitemap.xml`);
if (only) pages = pages.filter((p) => p.startsWith(only));
if (limit) pages = pages.slice(0, limit);
console.log(`check:crawl: ${pages.length} pages from the sitemap, on ${base}`);

const problems = [];
const add = (page, kind, detail) => problems.push({ page, kind, detail });

// 1. every page: status, h1 in the served HTML, and the links it names
const linkedFrom = new Map();
const htmlH1 = new Map();
const decode = (s) => s.replace(/&amp;/g, "&");
await pool(pages, 6, async (page, i) => {
  const r = await get(page);
  if (r.status !== 200)
    add(page, "status", `${r.status}${r.error ? ` ${r.error}` : ""}`);
  htmlH1.set(page, (r.body.match(/<h1[\s>]/g) ?? []).length);
  for (const m of r.body.matchAll(/\s(?:href|src)="(\/[^"#]*)/g)) {
    const link = decode(m[1]);
    if (link.startsWith("/_next/") || link.startsWith("//")) continue;
    if (!linkedFrom.has(link)) linkedFrom.set(link, []);
    const from = linkedFrom.get(link);
    if (from.length < 3 && !from.includes(page)) from.push(page);
  }
  if ((i + 1) % 250 === 0)
    console.log(`  pages ${i + 1}/${pages.length} (${secs()})`);
});

// 2. every internal link and picture not already fetched as a page
const fetched = new Set(pages);
const links = [...linkedFrom.keys()].filter((l) => !fetched.has(l));
console.log(
  `  ${links.length} more internal links and pictures to check (${secs()})`,
);
await pool(links, 6, async (link) => {
  const asset = /\.\w{2,5}(\?|$)/.test(link);
  let r = await get(link, asset ? "HEAD" : "GET");
  if (asset && r.status === 405) r = await get(link);
  if (r.status !== 200)
    add(linkedFrom.get(link).join(", "), "link", `${link} answers ${r.status}`);
});

// 3. the browser pass: console errors, page errors, failed requests, h1
const domH1 = new Map();
if (consolePass) {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const tab = await context.newPage();
  const host = new URL(base).host;
  let current = "";
  // Vercel serves its analytics scripts only on Vercel; a local server answers 404
  const vercelOnly = (s) => s.includes("/_vercel/");
  tab.on("console", (m) => {
    const text = m.text();
    // a failed load is reported below with its path, from the response
    if (
      m.type() !== "error" ||
      vercelOnly(text) ||
      text.startsWith("Failed to load resource")
    )
      return;
    add(current, "console", text.slice(0, 300));
  });
  tab.on("pageerror", (e) =>
    add(current, "pageerror", e.message.slice(0, 300)),
  );
  tab.on("response", (r) => {
    const u = new URL(r.url());
    if (u.host === host && r.status() >= 400 && !vercelOnly(u.pathname))
      add(current, "request", `${u.pathname}${u.search} answers ${r.status()}`);
  });
  tab.on("requestfailed", (r) => {
    const u = new URL(r.url());
    const why = r.failure()?.errorText ?? "";
    // a navigation away cancels what the last page still had in flight
    if (u.host === host && !/ERR_ABORTED/.test(why))
      add(current, "request", `${u.pathname} failed: ${why}`);
  });
  for (const [i, page] of pages.entries()) {
    current = page;
    try {
      await tab.goto(base + page, { waitUntil: "load", timeout: 60_000 });
      await tab.waitForTimeout(400);
      domH1.set(page, await tab.locator("h1").count());
    } catch (e) {
      add(page, "browser", e.message.split("\n")[0].slice(0, 200));
    }
    if ((i + 1) % 100 === 0)
      console.log(`  browser ${i + 1}/${pages.length} (${secs()})`);
  }
  current = "(after the last page)";
  await browser.close();
}

for (const page of pages) {
  const n = domH1.get(page) ?? htmlH1.get(page);
  if (n !== 1) add(page, "h1", `${n} h1 headings`);
}

// Report: grouped by kind and by what went wrong, so one bug on 900 pages is one line.
const groups = new Map();
for (const p of problems) {
  const key = `${p.kind}: ${p.detail.replace(/\d{4,}/g, "N")}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(p.page);
}
for (const [key, where] of [...groups].sort(
  (a, b) => b[1].length - a[1].length,
))
  console.log(
    `✗ ${key}\n    ${where.length} page(s): ${where.slice(0, 4).join(" · ")}${where.length > 4 ? " …" : ""}`,
  );
if (json)
  writeFileSync(
    json,
    JSON.stringify(
      { base, pages: pages.length, links: links.length, problems },
      null,
      1,
    ),
  );
console.log(
  `check:crawl: ${pages.length} pages, ${links.length} more links, ${problems.length} problem(s) in ${groups.size} group(s) (${secs()})`,
);
process.exit(problems.length ? 1 : 0);
