#!/usr/bin/env node
/**
 * One browser pass over a page of each kind (scripts/check/pages.json), in
 * the light and the dark theme, on the production build:
 *   - accessibility: axe-core against WCAG 2.0, 2.1 and 2.2, levels A and AA
 *     (status item tfl-kit-wcag). An automated scan finds only part of
 *     WCAG; keyboard and screen-reader passes stay manual.
 *   - security: anything the Content Security Policy blocks or would block,
 *     plus page errors (status item tfl-kit-security).
 *   - privacy: any host a page talks to that is not on the allow list in
 *     pages.json, and any cookie it sets (status item tfl-kit-privacy).
 * Fails on any problem not accepted in scripts/check/pages-baseline.json.
 *
 *   npm run check:pages               after `npm run build`
 *   npm run check:pages -- --update   accept today's problems as known
 *   npm run check:pages -- --json out.json   also write every finding
 *
 * Plain Node with Playwright and axe-core, no project imports, so the TFL
 * kit can carry it with the app's own page list.
 */
import { spawn } from "node:child_process";
import { execSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const CONFIG = "scripts/check/pages.json";
const BASELINE = "scripts/check/pages-baseline.json";
/** One line a run, read by /tfl/kit. */
const LOG = "docs/plans/pages-log.jsonl";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const cfg = JSON.parse(readFileSync(CONFIG, "utf8"));
const args = process.argv.slice(2);
const update = args.includes("--update");
const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : "";
const known = new Set(
  existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : [],
);
const base = `http://localhost:${cfg.port}`;

if (!existsSync(".next/BUILD_ID")) {
  console.error("check:pages needs a production build first (npm run build).");
  process.exit(1);
}
const server = spawn("npx", ["next", "start", "-p", String(cfg.port)], {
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
    if (i > 120) throw new Error(`no server on port ${cfg.port}`);
    await new Promise((r) => setTimeout(r, 250));
  }
}

/** One finding per rule per page kind per theme: the key the baseline keeps. */
const findings = [];
const add = (f) =>
  findings.push({ ...f, key: `${f.kind} | ${f.theme} | ${f.rule}` });

/** Privacy: hosts outside the allow list, and cookies, per page. */
const allowed = (host) =>
  (cfg.hosts ?? []).some((h) =>
    h.startsWith("*.") ? host.endsWith(h.slice(1)) : host === h,
  );
const hostsSeen = new Set();

const browser = await chromium.launch();
try {
  for (const theme of ["light", "dark"]) {
    const context = await browser.newContext({
      colorScheme: theme,
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    let kind = "";
    let calls = new Set();
    page.on("request", (r) => {
      const u = new URL(r.url());
      if (!u.protocol.startsWith("http") || u.host === `localhost:${cfg.port}`)
        return;
      hostsSeen.add(u.hostname);
      calls.add(u.hostname);
    });
    page.on("console", (m) => {
      const t = m.text();
      if (/Content Security Policy/i.test(t))
        add({
          kind,
          theme,
          rule: "csp",
          impact: "security",
          text: t.slice(0, 300),
        });
    });
    page.on("pageerror", (e) =>
      add({
        kind,
        theme,
        rule: "page-error",
        impact: "error",
        text: String(e).slice(0, 300),
      }),
    );
    for (const [k, path] of Object.entries(cfg.pages)) {
      kind = k;
      calls = new Set();
      const res = await page.goto(base + path, { waitUntil: "load" });
      if (!res || res.status() !== 200)
        add({
          kind,
          theme,
          rule: "status",
          impact: "error",
          text: `${path} answered ${res?.status()}`,
        });
      await page.waitForTimeout(800);
      const strangers = [...calls].filter((h) => !allowed(h));
      if (strangers.length)
        add({
          kind,
          theme,
          rule: "privacy-host",
          impact: "privacy",
          text: `talks to ${strangers.sort().join(", ")}`,
        });
      const cookies = await context.cookies();
      if (cookies.length)
        add({
          kind,
          theme,
          rule: "privacy-cookie",
          impact: "privacy",
          text: `sets cookies ${cookies.map((c) => `${c.name} (${c.domain})`).join(", ")}`,
        });
      await context.clearCookies();
      await page.addScriptTag({ content: AXE });
      const result = await page.evaluate(
        (tags) =>
          window.axe.run(document, { runOnly: { type: "tag", values: tags } }),
        TAGS,
      );
      for (const v of result.violations)
        add({
          kind,
          theme,
          rule: v.id,
          impact: v.impact,
          text: v.help,
          count: v.nodes.length,
          where: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
          html: v.nodes.slice(0, 3).map((n) => n.html.slice(0, 300)),
          sample: v.nodes[0]?.failureSummary?.split("\n").slice(0, 3).join(" "),
        });
    }
    await context.close();
  }
} finally {
  await browser.close();
  stop();
}

const fresh = findings.filter((f) => !known.has(f.key));
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(findings, null, 2));
const byRule = new Map();
for (const f of findings) {
  const r = byRule.get(f.rule) ?? {
    impact: f.impact,
    text: f.text,
    kinds: new Set(),
    nodes: 0,
  };
  r.kinds.add(`${f.kind} (${f.theme})`);
  r.nodes += f.count ?? 1;
  byRule.set(f.rule, r);
}
for (const [rule, r] of byRule)
  console.log(
    `  ${rule} [${r.impact}] ${r.nodes}x: ${r.text}\n    on ${[...r.kinds].join(", ")}`,
  );

let commit = "";
try {
  commit = execSync("git rev-parse --short HEAD").toString().trim();
} catch {}
appendFileSync(
  LOG,
  JSON.stringify({
    date: new Date().toISOString().slice(0, 10),
    commit,
    kinds: Object.keys(cfg.pages).length,
    known: findings.length - fresh.length,
    new: update ? 0 : fresh.length,
    rules: Object.fromEntries([...byRule].map(([rule, r]) => [rule, r.nodes])),
    hosts: [...hostsSeen].sort(),
    baselined: update || undefined,
    ok: update || fresh.length === 0,
  }) + "\n",
);

if (update) {
  writeFileSync(
    BASELINE,
    JSON.stringify([...new Set(findings.map((f) => f.key))].sort(), null, 2) +
      "\n",
  );
  console.log(
    `check:pages: ${findings.length} known problem(s) written to ${BASELINE}`,
  );
} else if (fresh.length) {
  console.error(`check:pages failed: ${fresh.length} new problem(s):`);
  for (const f of fresh) console.error(`  ${f.key}: ${f.text}`);
  process.exit(1);
} else
  console.log(
    `check:pages: ${Object.keys(cfg.pages).length} page kinds, light and dark: nothing new` +
      (findings.length ? ` (${findings.length} known)` : ""),
  );
