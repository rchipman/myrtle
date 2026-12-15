#!/usr/bin/env node
/**
 * check:design-pages (design-checks-strict): no sideways scroll on a phone.
 * Opens each page kind in scripts/check/pages.json (the list check:pages
 * uses) in one tab at 390 x 844 and fails when the page is wider than the
 * screen, naming the widest elements that stick out. RULES.md, Layout and
 * spacing: "No sideways scroll on a phone (390px)".
 *
 * Text contrast is not here: check:pages already runs axe's colour-contrast
 * rule (WCAG AA) on the same pages in light and dark, as a line in the sand.
 *
 * Breaks from before the rule sit in design-pages-baseline.json as
 * { "kind": "why" }; it only shrinks (a listed kind that fits now fails
 * until it is removed). Needs pages, so it runs in build:main after the
 * production build, beside check:pages, never beside another build.
 *
 *   npm run check:design-pages                 after npm run build
 *   npm run check:design-pages -- --base http://localhost:3000   against a running server
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const DIR = new URL(".", import.meta.url).pathname;
const cfg = JSON.parse(readFileSync(`${DIR}pages.json`, "utf8"));
const baseline = JSON.parse(
  readFileSync(`${DIR}design-pages-baseline.json`, "utf8"),
);
const args = process.argv.slice(2);
const PORT = cfg.port + 1;
let base = args.includes("--base") ? args[args.indexOf("--base") + 1] : "";
const WIDTH = 390;

let stop = () => {};
if (!base) {
  if (!existsSync(".next/BUILD_ID")) {
    console.error(
      "check:design-pages needs a production build first (npm run build), or --base <url>.",
    );
    process.exit(1);
  }
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    stdio: "ignore",
    detached: true,
  });
  stop = () => {
    try {
      process.kill(-server.pid);
    } catch {}
  };
  process.on("exit", stop);
  base = `http://localhost:${PORT}`;
  for (let i = 0; ; i++) {
    try {
      await fetch(`${base}/favicon.ico`);
      break;
    } catch {
      if (i > 120) throw new Error(`no server on port ${PORT}`);
      await new Promise((r) => setTimeout(r, 250));
    }
  }
}

/** In the page: how far it scrolls sideways, and what sticks out. */
function measure() {
  const vw = document.documentElement.clientWidth;
  const over = document.documentElement.scrollWidth - vw;
  const out = [];
  if (over > 1)
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.right <= vw + 1) continue;
      // skip what a scrolling or clipping ancestor holds in
      let p = el.parentElement;
      let held = false;
      while (p && p !== document.body) {
        const s = getComputedStyle(p);
        if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) {
          held = true;
          break;
        }
        p = p.parentElement;
      }
      if (held) continue;
      const cls = typeof el.className === "string" ? el.className : "";
      out.push({
        el: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${cls ? `.${cls.split(/\s+/).slice(0, 3).join(".")}` : ""}`,
        right: Math.round(r.right),
      });
    }
  return { over, out: out.sort((a, b) => b.right - a.right).slice(0, 3) };
}

const fails = [];
const fit = [];
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  for (const [kind, path] of Object.entries(cfg.pages)) {
    await page.goto(base + path, { waitUntil: "load" });
    await page.waitForTimeout(800);
    const { over, out } = await page.evaluate(measure);
    if (over <= 1) {
      if (kind in baseline) fit.push(kind);
      continue;
    }
    const line = `${kind} (${path}) scrolls ${over}px sideways at ${WIDTH}px; sticking out: ${out.map((o) => `${o.el} to ${o.right}px`).join(", ") || "nothing named"}`;
    if (kind in baseline) console.log(`  known: ${line}`);
    else fails.push(line);
  }
  await context.close();
} finally {
  await browser.close();
  stop();
}

for (const kind of fit)
  fails.push(
    `${kind} fits at ${WIDTH}px now: remove it from design-pages-baseline.json.`,
  );
if (fails.length) {
  console.error(
    `check:design-pages: ${fails.length} problem(s). No sideways scroll on a phone (docs/design-system/RULES.md):`,
  );
  for (const f of fails) console.error(`  ${f}`);
  process.exit(1);
}
console.log(
  `check:design-pages: ${Object.keys(cfg.pages).length} page kinds fit a ${WIDTH}px phone${Object.keys(baseline).length ? ` (${Object.keys(baseline).length} known)` : ""}.`,
);
