#!/usr/bin/env node
/**
 * Keep it fast (speed plan step 8, docs/plans/performance.md). After a
 * production build, starts the server, opens one page nobody has opened yet
 * for each kind listed in scripts/check/speed.json, and fails when a kind is
 * much slower than its baseline (scripts/check/speed-baseline.json) or over
 * the limit. Each run, with the build time if BUILD_SECONDS is set, is added
 * to docs/plans/speed-log.jsonl.
 *
 *   npm run check:speed            after `npm run build`
 *   npm run check:speed -- --update   accept today's numbers as the baseline
 *
 * Run by scripts/build-main.sh after the release build. Plain Node, no
 * project imports, so the TFL kit can carry it (status item tfl-kit-speed).
 */
import { spawn, execSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";

const CONFIG = "scripts/check/speed.json";
const BASELINE = "scripts/check/speed-baseline.json";
const LOG = "docs/plans/speed-log.jsonl";

const cfg = JSON.parse(readFileSync(CONFIG, "utf8"));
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
const check = (name, r, was) => {
  if (r.status !== 200)
    problems.push(`${name}: ${r.path} answered ${r.status}`);
  if (r.cached)
    problems.push(
      `${name}: ${r.path} came from the cache (run right after a fresh build, with pages not built ahead)`,
    );
  if (r.ms > cfg.limitMs)
    problems.push(
      `${name}: ${r.path} took ${r.ms} ms, over the ${cfg.limitMs} ms limit`,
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

const cachedRun = [first, ...Object.values(kinds).flat()].some((r) => r.cached);
if (cachedRun) {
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
    ok: problems.length === 0,
  }) + "\n",
);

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
