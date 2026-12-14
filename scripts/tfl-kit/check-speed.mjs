#!/usr/bin/env node
/**
 * tfl-kit speed check (Next.js). After a production build, starts the
 * server, opens one page nobody has opened yet for each kind listed in
 * speed.json, and fails when a kind is much slower than its baseline
 * (speed-baseline.json) or over the limit. Each run, with the build time if
 * BUILD_SECONDS is set, is added to speed-log.jsonl. Learned on Myrtle's
 * fast-pages work (2026-12-14).
 *
 *   npm run check:speed            after `npm run build`
 *   npm run check:speed -- --update   accept today's numbers as the baseline
 *
 * Run it in the release build, after `next build`. Plain Node, no project
 * imports.
 * Lines in the sand (Rob, 2026-12-14), from web.dev's Time to First Byte
 * guidance (good under 0.8 s, poor over 1.8 s). Fixed here in the kit, the
 * same in every repo; no baseline, config or --update accepts them:
 *   - every page kind answers 200;
 *   - no page kind, opened cold, takes over 1800 ms to answer (speed.json
 *     limitMs may be stricter, never looser).
 * The baseline then guards against drift well inside the line.
 * Source of truth: ~/Projects/tfl/studio/kit. Vendored per repo by
 * install.mjs; don't edit the copy.
 */
import { spawn, execSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";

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
const CONFIG = `${DIR}/speed.json`;
const BASELINE = `${DIR}/speed-baseline.json`;
const LOG = `${LOGS}/speed-log.jsonl`;

const cfg = JSON.parse(readFileSync(CONFIG, "utf8"));
/** Lines in the sand: see the header. */
const LINE_MS = 1800;
const limitMs = Math.min(cfg.limitMs ?? LINE_MS, LINE_MS);
const update = process.argv.includes("--update");
const base = existsSync(BASELINE)
  ? JSON.parse(readFileSync(BASELINE, "utf8"))
  : {};
const url = (p) => `http://localhost:${cfg.port}${p}`;

if (!existsSync(".next/BUILD_ID")) {
  console.error("check:speed needs a production build first (npm run build).");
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

async function ready() {
  for (let i = 0; i < 120; i++) {
    try {
      await fetch(url("/favicon.ico"));
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw new Error(`the server did not start on port ${cfg.port}`);
}

/** Time to the last byte of one page; notes when it came from a cache. */
async function time(path) {
  const t = performance.now();
  const res = await fetch(url(path));
  await res.arrayBuffer();
  const ms = Math.round(performance.now() - t);
  const cache = res.headers.get("x-nextjs-cache");
  return { path, ms, status: res.status, cached: cache === "HIT" };
}

await ready();
const first = await time(cfg.first);
const kinds = {};
for (const [kind, paths] of Object.entries(cfg.kinds)) {
  kinds[kind] = [];
  for (const p of paths) kinds[kind].push(await time(p));
}
stop();

const problems = [];
/** Crossed lines: fail even with --update. */
const lines = [];
const check = (name, r, was) => {
  if (r.status !== 200) lines.push(`${name}: ${r.path} answered ${r.status}`);
  if (r.cached)
    problems.push(
      `${name}: ${r.path} came from the cache (run right after a fresh build, with pages not built ahead)`,
    );
  if (r.ms > limitMs)
    lines.push(
      `${name}: ${r.path} took ${r.ms} ms, over the ${limitMs} ms line`,
    );
  if (was && r.ms > Math.max(was * cfg.slowerBy, was + cfg.graceMs))
    problems.push(`${name}: ${r.path} took ${r.ms} ms, was ${was} ms`);
};
const slowest = (rs) => rs.reduce((a, b) => (b.ms > a.ms ? b : a));
const today = { "first after start": first.ms };
check("first after start", first, base["first after start"]);
for (const [kind, rs] of Object.entries(kinds)) {
  const s = slowest(rs);
  today[kind] = s.ms;
  check(kind, s, base[kind]);
}

for (const [k, ms] of Object.entries(today))
  console.log(
    `  ${k.padEnd(18)} ${String(ms).padStart(5)} ms${base[k] ? `  (baseline ${base[k]})` : ""}`,
  );

const cachedRun = [first, ...Object.values(kinds).flat()].filter(
  (r) => r.cached,
);
for (const r of cachedRun)
  if (!problems.some((p) => p.includes(` ${r.path} came from the cache`)))
    problems.push(`${r.path} came from the cache`);
if (cachedRun.length) {
  console.error(
    "check:speed failed:\n" + problems.map((p) => `  ${p}`).join("\n"),
  );
  console.error("Nothing logged: cached pages say nothing about speed.");
  process.exit(1);
}

let commit = "";
try {
  commit = execSync("git rev-parse --short HEAD").toString().trim();
} catch {}
appendFileSync(
  LOG,
  JSON.stringify({
    date: new Date().toISOString().slice(0, 10),
    commit,
    buildSeconds: process.env.BUILD_SECONDS
      ? Number(process.env.BUILD_SECONDS)
      : undefined,
    ms: today,
    lines: lines.length || undefined,
    ok: problems.length === 0 && lines.length === 0,
  }) + "\n",
);

if (lines.length) {
  console.error(
    "check:speed failed, line in the sand (no baseline accepts it):\n" +
      lines.map((p) => `  ${p}`).join("\n"),
  );
  process.exit(1);
}
if (update) {
  writeFileSync(BASELINE, JSON.stringify(today, null, 2) + "\n");
  console.log(`check:speed: baseline updated (${BASELINE})`);
} else if (problems.length) {
  console.error(
    "check:speed failed:\n" + problems.map((p) => `  ${p}`).join("\n"),
  );
  console.error(
    "If the change is expected, accept it with npm run check:speed -- --update.",
  );
  process.exit(1);
} else console.log("check:speed: no page kind is slower than its baseline.");
