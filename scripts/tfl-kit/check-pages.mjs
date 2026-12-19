#!/usr/bin/env node
/**
 * tfl-kit pages check (Next.js). One browser pass over a page of each kind
 * (pages.json), in the light and the dark theme, on the production build:
 *   - accessibility: axe-core against WCAG 2.0, 2.1 and 2.2, levels A and AA
 *     (status item tfl-kit-wcag). An automated scan finds only part of
 *     WCAG; keyboard and screen-reader passes stay manual.
 *   - security: anything the Content Security Policy blocks or would block,
 *     plus page errors (status item tfl-kit-security).
 *   - privacy: any host a page talks to that is not on the allow list in
 *     pages.json, and any cookie it sets (status item tfl-kit-privacy).
 *   - search (light theme only): a unique title, a description of 50 to 160
 *     characters, a canonical URL, a share card, lang and one h1 on each page
 *     kind; the sitemap lists every indexable kind and nothing marked
 *     noindex or under a private prefix (pages.json private, default /tfl); robots.txt points at it (status item tfl-kit-seo).
 * Fails on any problem not accepted in pages-baseline.json. Needs the
 * playwright and axe-core dev dependencies.
 *
 *   npm run check:pages               after `npm run build`
 *   npm run check:pages -- --update   accept today's problems as known
 *   npm run check:pages -- --json out.json   also write every finding
 *
 * Plain Node with Playwright and axe-core, no project imports.
 * Lines in the sand (Rob, 2026-12-14), each from a published standard
 * where one exists. Fixed here in the kit, the same in every repo: no
 * baseline, config or --update accepts them, and no reason argues them
 * away. Fix it, or the release waits. Changing one is a change to this
 * file, by Rob.
 *   - accessibility, WCAG 2.2 Level AA (a superset of what the laws name:
 *     ADA Title II and EN 301 549 name 2.1 AA, Section 508 names 2.0 AA;
 *     only the retired 4.1.1 is missing from 2.2): every axe violation of
 *     a WCAG 2.0/2.1/2.2 A or AA rule. axe runs only those rules, so
 *     nothing it finds is optional.
 *   - security, OWASP Secure Headers Project: each page sends
 *     X-Content-Type-Options nosniff, a Referrer-Policy, frame protection
 *     (X-Frame-Options or CSP frame-ancestors) and no X-Powered-By; plus
 *     no Content Security Policy report, no page error, and 200 on each kind.
 *     No secret in the client bundle (.next/static): a provider key
 *     shape (Google, Anthropic, OpenAI, GitHub, AWS, Stripe live, Supabase
 *     service role) or a private key block.
 *   - privacy, ePrivacy Directive art. 5(3) and GDPR: no cookie set without
 *     consent (the kit has no consent banner, so no cookie at all), and no
 *     request to a known tracker or ad host (EasyPrivacy's big names).
 *   - search, Google Search Essentials and sitemaps.org: robots.txt does not
 *     shut out the whole site, the sitemap lists no noindex or private page,
 *     and every page has a lang and a title (also WCAG 3.1.1 and 2.4.2).
 *   House rules below that (description length, one h1, a canonical, a
 *   share card) can be baselined with a reason, and only shrink from there.
 * Source of truth: ~/Dev/studio/kit. Vendored per repo by
 * install.mjs; don't edit the copy.
 */
import { spawn } from "node:child_process";
import { execSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
/**
 * Where this repo keeps the check's files: .tfl-kit.json -> checks
 * { config, logs }, else scripts/tfl-kit and docs/tfl-kit.
 */
const KIT = existsSync(".tfl-kit.json")
  ? (JSON.parse(readFileSync(".tfl-kit.json", "utf8")).checks ?? {})
  : {};
const DIR = KIT.config ?? "scripts/tfl-kit";
// Logs may live outside the repo, in the studio (products/<id>/logs): ~ is home.
const LOGS = (KIT.logs ?? "docs/tfl-kit").replace(/^~(?=\/)/, homedir());
mkdirSync(LOGS, { recursive: true });
const CONFIG = `${DIR}/pages.json`;
const BASELINE = `${DIR}/pages-baseline.json`;
/** One line a run. */
const LOG = `${LOGS}/pages-log.jsonl`;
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
/** Known tracker and ad hosts: a line in the sand, whatever the allow list says. */
const TRACKER =
  /(^|\.)(google-analytics\.com|googletagmanager\.com|doubleclick\.net|googlesyndication\.com|googleadservices\.com|facebook\.(com|net)|connect\.facebook\.net|hotjar\.(com|io)|segment\.(com|io)|mixpanel\.com|amplitude\.com|clarity\.ms|bing\.com|ads-twitter\.com|analytics\.tiktok\.com|linkedin\.com|scorecardresearch\.com|quantserve\.com|criteo\.(com|net)|taboola\.com|outbrain\.com|fullstory\.com|heap\.io|intercom\.io)$/;
/** Search: what each page kind says about itself, read in the light pass. */
const seo = {};
let siteFiles = { robots: "", sitemap: "" };
const readSeo = () => {
  const meta = (sel) =>
    document.querySelector(sel)?.getAttribute("content") ?? "";
  return {
    title: document.title.trim(),
    description: meta('meta[name="description"]').trim(),
    canonical: document.querySelector('link[rel="canonical"]')?.href ?? "",
    ogTitle: meta('meta[property="og:title"]'),
    ogImage: meta('meta[property="og:image"]'),
    card: meta('meta[name="twitter:card"]'),
    lang: document.documentElement.lang,
    h1: document.querySelectorAll("h1").length,
    noindex: /noindex/i.test(meta('meta[name="robots"]')),
    jsonLd: [
      ...document.querySelectorAll('script[type="application/ld+json"]'),
    ].flatMap((s) => {
      try {
        const j = JSON.parse(s.textContent);
        return [j["@graph"] ?? j].flat().map((x) => x["@type"]);
      } catch {
        return ["invalid"];
      }
    }),
  };
};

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
      if (res && theme === "light") {
        const h = await res.allHeaders();
        const csp = h["content-security-policy"] ?? "";
        const missing = [
          h["x-content-type-options"] !== "nosniff" &&
            "X-Content-Type-Options: nosniff",
          !h["referrer-policy"] && "Referrer-Policy",
          !h["x-frame-options"] &&
            !/frame-ancestors/.test(csp) &&
            "X-Frame-Options or CSP frame-ancestors",
          h["x-powered-by"] && `no X-Powered-By (sends ${h["x-powered-by"]})`,
        ].filter(Boolean);
        if (missing.length)
          add({
            kind,
            theme,
            rule: "security-headers",
            impact: "security",
            text: `missing ${missing.join(", ")}`,
          });
      }
      if (!res || res.status() !== 200)
        add({
          kind,
          theme,
          rule: "status",
          impact: "error",
          text: `${path} answered ${res?.status()}`,
        });
      await page.waitForTimeout(800);
      const spies = [...calls].filter((h) => TRACKER.test(h));
      if (spies.length)
        add({
          kind,
          theme,
          rule: "privacy-tracker",
          impact: "privacy",
          text: `talks to tracker ${spies.sort().join(", ")}`,
        });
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
      if (theme === "light")
        seo[kind] = { path, ...(await page.evaluate(readSeo)) };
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
          wcag: true,
          text: v.help,
          count: v.nodes.length,
          where: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
          html: v.nodes.slice(0, 3).map((n) => n.html.slice(0, 300)),
          sample: v.nodes[0]?.failureSummary?.split("\n").slice(0, 3).join(" "),
        });
    }
    await context.close();
  }
  const text = (path) =>
    fetch(`${base}${path}`).then((r) => (r.ok ? r.text() : ""));
  let sitemap = await text("/sitemap.xml");
  // A sitemap index (Myrtle's, one sitemap per page kind): read every sitemap
  // it lists, on this server, as one.
  if (sitemap.includes("<sitemapindex")) {
    const maps = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => new URL(m[1].trim()).pathname,
    );
    sitemap = (await Promise.all(maps.map(text))).join("\n");
  }
  siteFiles = { robots: await text("/robots.txt"), sitemap };
} finally {
  await browser.close();
  stop();
}

// Search: per page kind, then the sitemap and robots.txt.
const seoAdd = (kind, rule, text) =>
  add({ kind, theme: "light", rule, impact: "search", text });
const titles = new Map();
for (const [kind, s] of Object.entries(seo)) {
  const dupe = titles.get(s.title);
  titles.set(s.title, kind);
  if (!s.lang) seoAdd(kind, "seo-lang", "no lang on <html>");
  if (s.h1 !== 1) seoAdd(kind, "seo-h1", `${s.h1} h1 elements, want 1`);
  if (s.noindex) continue; // private pages need no search fields
  if (!s.title) seoAdd(kind, "seo-title", "no title");
  else if (dupe)
    seoAdd(kind, "seo-title", `same title as ${dupe}: "${s.title}"`);
  const d = s.description.length;
  if (d < 50 || d > 160)
    seoAdd(
      kind,
      "seo-description",
      d ? `description is ${d} characters, want 50 to 160` : "no description",
    );
  if (!s.canonical) seoAdd(kind, "seo-canonical", "no canonical URL");
  if (!s.ogTitle || !s.ogImage || !s.card)
    seoAdd(
      kind,
      "seo-share",
      `share card missing ${[!s.ogTitle && "og:title", !s.ogImage && "og:image", !s.card && "twitter:card"].filter(Boolean).join(", ")}`,
    );
  if (s.jsonLd.includes("invalid"))
    seoAdd(kind, "seo-structured", "JSON-LD that does not parse");
}
{
  const { robots, sitemap } = siteFiles;
  if (!robots) seoAdd("site", "seo-robots", "no /robots.txt");
  else {
    if (!/^sitemap:/im.test(robots))
      seoAdd("site", "seo-robots", "robots.txt does not point at the sitemap");
    if (/^disallow:\s*\/\s*$/im.test(robots))
      seoAdd("site", "seo-robots", "robots.txt disallows the whole site");
  }
  if (!sitemap) seoAdd("site", "seo-sitemap", "no /sitemap.xml");
  else {
    const paths = new Set(
      [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        (m) => new URL(m[1].trim()).pathname.replace(/\/$/, "") || "/",
      ),
    );
    const hidden = cfg.private ?? ["/tfl"];
    const leaks = [...paths].filter((p) => hidden.some((h) => p.startsWith(h)));
    if (leaks.length)
      seoAdd(
        "site",
        "seo-sitemap",
        `sitemap lists ${leaks.length} private page(s): ${leaks.slice(0, 3).join(", ")}`,
      );
    for (const [kind, s] of Object.entries(seo)) {
      // a page whose canonical is another page is covered by that one
      const own = s.canonical ? new URL(s.canonical).pathname : s.path;
      const listed = paths.has(own);
      if (s.noindex && paths.has(s.path))
        seoAdd(kind, "seo-sitemap", `${s.path} is noindex but in the sitemap`);
      if (!s.noindex && !listed)
        seoAdd(kind, "seo-sitemap", `${own} is not in the sitemap`);
    }
  }
}
/**
 * Security: no secret in what the browser downloads (.next/static). Each
 * pattern is a provider's key shape or a private key block; a NEXT_PUBLIC_
 * value is in the bundle on purpose, so only these shapes count.
 */
const SECRETS = [
  ["Google API key", /AIza[0-9A-Za-z_-]{35}/],
  ["Anthropic key", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["OpenAI-style key", /\bsk-(?:proj-)?[A-Za-z0-9]{32,}/],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["Stripe secret key", /\b[sr]k_live_[0-9A-Za-z]{20,}/],
  ["Supabase service role", /"role"\s*:\s*"service_role"|service_role_key/i],
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];
if (existsSync(".next/static"))
  for (const f of readdirSync(".next/static", { recursive: true })) {
    const p = `.next/static/${f}`;
    if (!/\.(js|css|json|map|txt|html)$/.test(p)) continue;
    const text = readFileSync(p, "utf8");
    for (const [name, re] of SECRETS)
      if (re.test(text))
        add({
          kind: "site",
          theme: "light",
          rule: "secret-in-bundle",
          impact: "security",
          text: `${name} in ${p}`,
        });
  }
/** Lines in the sand: see the header. Never accepted by the baseline. */
const LINE_RULES = new Set([
  "secret-in-bundle",
  "csp",
  "page-error",
  "status",
  "security-headers",
  "privacy-cookie",
  "privacy-tracker",
  "seo-robots",
  "seo-lang",
]);
const isLine = (f) =>
  f.wcag ||
  LINE_RULES.has(f.rule) ||
  (f.rule === "seo-title" && /missing|no title/i.test(f.text)) ||
  (f.rule === "seo-sitemap" && /private page|noindex/.test(f.text));
const lines = findings.filter(isLine);
const fresh = findings.filter((f) => isLine(f) || !known.has(f.key));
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
    lines: lines.length || undefined,
    new: update ? 0 : fresh.length,
    rules: Object.fromEntries([...byRule].map(([rule, r]) => [rule, r.nodes])),
    hosts: [...hostsSeen].sort(),
    baselined: update || undefined,
    ok: lines.length === 0 && (update || fresh.length === 0),
  }) + "\n",
);

if (lines.length) {
  console.error(
    `check:pages failed: ${lines.length} line(s) in the sand crossed (no baseline accepts these):`,
  );
  for (const f of lines) console.error(`  ${f.key}: ${f.text}`);
  if (update) console.error("Nothing written to the baseline.");
  process.exit(1);
}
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
