#!/usr/bin/env node
/**
 * tfl-kit speed check (Next.js, or a plain Node server). After a production
 * build, starts the server, opens one page nobody has opened yet for each kind listed in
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
 * A repo's own line, set in speed.json and failed the same way:
 *   - maxKB: no page kind sends more than this many KB, compressed as a
 *     browser asks for it (br, gzip).
 *
 * Stack "node" in .tfl-kit.json (the studio hub, studio-kit-checks): no
 * build; speed.json `start` says how to start the server:
 *   { "command": ["node", "hub/server.mjs"], "ready": "/favicon.svg",
 *     "env": { "SOME_STATE": "{tmp}/state.json" } }
 * PORT is set to speed.json's port; {tmp} in an env value is a fresh
 * folder, removed after the run, so the server's state files stay apart.
 * A kind's page may be { "path": "/agents", "after": "/api/scanned" }: the
 * after path is read first, untimed, so a page is also timed once the
 * server has what it loads behind the first answer (studio-speed-lines).
 * Two more cases, each optional in speed.json, each failing over its own line
 * (hub-first-load-phone, 2026-12-16):
 *   "restart": { "env": { "HUB_WARM": "on" }, "paths": ["/"], "limitMs": 1000 }
 *     a second start with env laid over start.env (its warm-up and ticks on,
 *     as the live server runs), each path timed once the moment it answers:
 *     cold after a restart.
 *   "log": { "file": "~/Dev/studio/hub/service.log", "since": "^TFL studio hub:",
 *            "match": "^time GET (\\S+) 200 (\\d+) ms", "paths": ["/"],
 *            "p90Ms": 1000, "min": 10 }
 *     p90 of the live server's own timings since its last start (lines
 *     matching since), per path; a path with fewer than min timings is noted,
 *     not judged. A missing file is noted, not judged. With "release" (the
 *     live server's own checkout, e.g. ~/Dev/studio-release) the p90 is
 *     judged only when that checkout's "code" folders (e.g. ["hub/"]) match
 *     this commit's: before a restart the log is the old code's, and a push
 *     that fixes it must not be held by it.
 * Source of truth: ~/Dev/studio/kit. Vendored per repo by
 * install.mjs; don't edit the copy.
 */
import { spawn, execSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer, request } from "node:http";
import { cpus, homedir, loadavg, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/**
 * Where this repo keeps the check's files: .tfl-kit.json -> checks
 * { config, logs }, else scripts/tfl-kit and docs/tfl-kit.
 */
const TFL = existsSync(".tfl-kit.json")
  ? JSON.parse(readFileSync(".tfl-kit.json", "utf8"))
  : {};
const KIT = TFL.checks ?? {};
const NODE = TFL.stack === "node";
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
let limitMs = Math.min(cfg.limitMs ?? LINE_MS, LINE_MS);
const update = process.argv.includes("--update");
// A native build holding the heavy turn (kit/heavy.mjs) would skew every reading: wait for it.
// This file is vendored into other repos, so heavy.mjs comes from the studio's own kit (beside this file in the studio).
const heavyUrl = [join(dirname(fileURLToPath(import.meta.url)), "heavy.mjs"), join(process.env.STUDIO_HOME ?? join(homedir(), "Dev", "studio"), "kit", "heavy.mjs")].find((f) => existsSync(f));
if (heavyUrl) await (await import(pathToFileURL(heavyUrl).href)).waitWhileHeld("check:speed");
/**
 * A busy machine reads every page 2-5x its baseline (2026-12-16: load 17, five
 * pushes stuck). Above 1 load per core the baseline drift is noted, not failed,
 * and --update refuses; the hard lines (200, 1800 ms, maxKB) always fail, but a
 * repo's own stricter limitMs is not judged while busy.
 */
const LOAD = process.env.CHECK_SPEED_LOAD ? Number(process.env.CHECK_SPEED_LOAD) : loadavg()[0];
const BUSY = LOAD > cpus().length;
// Busy: only the fixed 1800 ms line is judged, not a repo's own stricter limitMs.
if (BUSY) limitMs = LINE_MS;
if (!NODE && !existsSync(".next/BUILD_ID")) {
  console.error("check:speed needs a production build first (npm run build).");
  process.exit(1);
}


// One check:speed at a time per port (status-page-speed-cold): a second run started beside the first
// waits for it, where it used to fail on "port in use". The lock is a folder holding its owner's pid;
// one whose owner is gone, or older than 20 minutes, is taken over. Released when this process exits.
{
  const lock = join(tmpdir(), `check-speed-${cfg.port}.lock`);
  const alive = (pid) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch (e) {
      return e.code === "EPERM";
    }
  };
  let told = false;
  let held = false;
  for (;;) {
    try {
      mkdirSync(lock);
      writeFileSync(join(lock, "pid"), String(process.pid));
      held = true;
      break;
    } catch (e) {
      if (e.code !== "EEXIST") break; // can't lock: carry on, the port check still guards
      let owner = 0;
      let age = 0;
      try {
        age = Date.now() - statSync(lock).mtimeMs;
        owner = Number(readFileSync(join(lock, "pid"), "utf8"));
      } catch {}
      // No pid yet (its owner died between mkdir and the write) is judged by age alone.
      if ((owner && !alive(owner)) || age > (owner ? 20 * 60000 : 10_000)) rmSync(lock, { recursive: true, force: true });
      else {
        if (!told) console.log(`check:speed: another run holds port ${cfg.port}; waiting for it.`);
        told = true;
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }
  // Release only a lock still ours: after 20 minutes another run may have taken it over.
  process.on("exit", () => {
    try {
      if (held && readFileSync(join(lock, "pid"), "utf8") === String(process.pid)) rmSync(lock, { recursive: true, force: true });
    } catch {}
  });
}

// Read only once the lock is ours: a run that waited must see the baseline the one before it set (--update).
const base = existsSync(BASELINE)
  ? JSON.parse(readFileSync(BASELINE, "utf8"))
  : {};

// A server already on the port would answer for ours, warm and maybe another checkout's.
await new Promise((resolve) => {
  const probe = createServer()
    .once("error", () => {
      console.error(`check:speed: port ${cfg.port} is already in use; stop what listens there first.`);
      process.exit(1);
    })
    .listen(cfg.port, "127.0.0.1", () => probe.close(resolve));
});

let tmp = null;
let server = null;
/** The server's exit code once it has stopped: a server that dies at start fails the check, not the wait. */
let exited = null;
/** Starts the server, env (a restart's) laid over start.env, in a fresh {tmp}. */
const start = (more = {}) => {
  tmp = NODE ? mkdtempSync(join(tmpdir(), "tfl-speed-")) : null;
  exited = null;
  server = NODE
    ? spawn(cfg.start.command[0], cfg.start.command.slice(1), {
        stdio: "ignore",
        detached: true,
        env: {
          ...process.env,
          ...Object.fromEntries(
            Object.entries({ ...cfg.start.env, ...more }).map(([k, v]) => [
              k,
              String(v).replaceAll("{tmp}", tmp),
            ]),
          ),
          PORT: String(cfg.port),
        },
      })
    : spawn("npx", ["next", "start", "-p", String(cfg.port)], {
        stdio: "ignore",
        detached: true,
      });
  const mine = server;
  mine.on("exit", (code) => {
    if (server === mine) exited = code ?? "a signal";
  });
};
/** Stops the server and waits for it to be gone, so the port is free again. */
const stop = () => {
  const s = server;
  server = null;
  try {
    process.kill(-s.pid);
  } catch {}
  if (tmp) rmSync(tmp, { recursive: true, force: true });
  tmp = null;
  return s && s.exitCode === null && s.signalCode === null
    ? new Promise((r) => s.once("exit", r))
    : Promise.resolve();
};
process.on("exit", () => {
  if (server) {
    try {
      process.kill(-server.pid);
    } catch {}
  }
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});
start();

/**
 * One GET of path, read to the last byte, asking for compression as a
 * browser does: status, headers and the bytes on the wire.
 */
const get = (path) =>
  new Promise((resolve, reject) => {
    const req = request(
      {
        host: "127.0.0.1",
        port: cfg.port,
        path,
        headers: { "accept-encoding": "br, gzip" },
      },
      (res) => {
        let bytes = 0;
        res.on("data", (c) => (bytes += c.length));
        res.on("end", () =>
          resolve({ status: res.statusCode, headers: res.headers, bytes }),
        );
        res.on("error", reject);
      },
    );
    req.on("error", reject);
    // A page that never finishes fails the run instead of holding it.
    req.setTimeout(30000, () => req.destroy(new Error(`${path} gave no answer in 30 s`)));
    req.end();
  });

async function ready() {
  const path = (NODE && cfg.start.ready) || "/favicon.ico";
  for (let i = 0; i < 120; i++) {
    if (exited !== null) throw new Error(`the server stopped at start (exit ${exited})`);
    try {
      await get(path);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw new Error(`the server did not start on port ${cfg.port}`);
}

/** Time to the last byte of one page and its size; notes when it came from a cache. */
async function time(path) {
  const t = performance.now();
  const res = await get(path);
  const ms = Math.round(performance.now() - t);
  const cached = res.headers["x-nextjs-cache"] === "HIT";
  return { path, ms, bytes: res.bytes, kb: Math.round(res.bytes / 102.4) / 10, status: res.status, cached };
}

await ready();
const first = await time(cfg.first);
const kinds = {};
for (const [kind, paths] of Object.entries(cfg.kinds)) {
  kinds[kind] = [];
  for (const p of paths) {
    if (p.after) await get(p.after);
    kinds[kind].push(await time(p.path ?? p));
  }
}
await stop();

/** Cold after a restart: a second server, as the live one starts, each path timed the moment it answers. */
const restart = [];
if (cfg.restart) {
  start(cfg.restart.env);
  await ready();
  for (const p of cfg.restart.paths ?? [cfg.first]) restart.push(await time(p));
  await stop();
}

/** Nearest-rank p90 of a list of numbers. */
const p90 = (ms) => {
  const s = [...ms].sort((a, b) => a - b);
  return s[Math.max(0, Math.ceil(s.length * 0.9) - 1)];
};
/** Each path's timings from a server log's text, since the last line matching since. */
const logTimings = (text, { since, match, paths }) => {
  const lines = text.split("\n");
  const from = since ? lines.findLastIndex((l) => new RegExp(since).test(l)) : -1;
  const re = new RegExp(match);
  const out = Object.fromEntries(paths.map((p) => [p, []]));
  for (const l of lines.slice(from + 1)) {
    const m = re.exec(l);
    if (m && m[1] in out) out[m[1]].push(Number(m[2]));
  }
  return out;
};
const logged = {};
const logNotes = [];
if (cfg.log) {
  const file = cfg.log.file.replace(/^~(?=\/)/, homedir());
  const release = cfg.log.release?.replace(/^~(?=\/)/, homedir());
  const git = (args, cwd = ".") => {
    try {
      return execSync(`git ${args}`, { cwd, stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    } catch {
      return null;
    }
  };
  const live = release ? git("rev-parse HEAD", release) ?? "" : "";
  const same = !release || (live && git(`diff --quiet ${live} HEAD -- ${(cfg.log.code ?? ["."]).join(" ")}`) !== null);
  if (!existsSync(file)) logNotes.push(`no ${cfg.log.file} here, so no live p90`);
  else if (!same) logNotes.push(`the live server runs ${live.slice(0, 7) || "nothing known"}, older code than this commit, so its p90 is noted, not judged`);
  if (existsSync(file))
    for (const [p, ms] of Object.entries(logTimings(readFileSync(file, "utf8"), cfg.log)))
      if (ms.length < (cfg.log.min ?? 10))
        logNotes.push(`${p}: ${ms.length} timings since the last start, too few for a p90`);
      else logged[p] = { p90: p90(ms), n: ms.length, judged: !!same };
}

const problems = [];
/** Baseline drift seen while the machine was busy: noted, not failed. */
const busyNotes = [];
/** Crossed lines: fail even with --update. */
const lines = [];
const check = (name, r, was) => {
  if (r.cached)
    problems.push(
      `${name}: ${r.path} came from the cache (run right after a fresh build, with pages not built ahead)`,
    );
  if (r.ms > limitMs)
    lines.push(
      `${name}: ${r.path} took ${r.ms} ms, over the ${limitMs} ms line`,
    );
  if (was && r.ms > Math.max(was * cfg.slowerBy, was + cfg.graceMs)) {
    if (BUSY) busyNotes.push(`${name}: ${r.path} took ${r.ms} ms, was ${was} ms`);
    else problems.push(`${name}: ${r.path} took ${r.ms} ms, was ${was} ms`);
  }
};
const slowest = (rs) => rs.reduce((a, b) => (b.ms > a.ms ? b : a));
const today = { "first after start": first.ms };
const restartLine = BUSY ? LINE_MS : Math.min(cfg.restart?.limitMs ?? limitMs, LINE_MS);
for (const r of restart) {
  today[`restart ${r.path}`] = r.ms;
  if (r.status !== 200) lines.push(`cold after a restart: ${r.path} answered ${r.status}`);
  if (r.ms > restartLine)
    lines.push(`cold after a restart: ${r.path} took ${r.ms} ms, over the ${restartLine} ms line`);
}
for (const [p, { p90: ms, n, judged }] of Object.entries(logged)) {
  today[`live p90 ${p}`] = ms;
  if (ms > cfg.log.p90Ms && judged)
    lines.push(`live: ${p} p90 ${ms} ms over ${n} timings since the hub's last start, over the ${cfg.log.p90Ms} ms line`);
}
check("first after start", first, base["first after start"]);
for (const [kind, rs] of Object.entries(kinds)) {
  const s = slowest(rs);
  today[kind] = s.ms;
  check(kind, s, base[kind]);
}
/** The largest page of each kind, in KB on the wire; every page answers 200 and is held to maxKB. */
const kb = { "first after start": first.kb };
for (const [kind, rs] of Object.entries(kinds)) kb[kind] = Math.max(...rs.map((r) => r.kb));
for (const [kind, rs] of [["first after start", [first]], ...Object.entries(kinds)])
  for (const r of rs) {
    if (r.status !== 200) lines.push(`${kind}: ${r.path} answered ${r.status}`);
    if (cfg.maxKB && r.bytes > cfg.maxKB * 1024)
      lines.push(`${kind}: ${r.path} sent ${r.kb} KB, over the ${cfg.maxKB} KB line`);
  }

for (const [k, ms] of Object.entries(today))
  console.log(
    `  ${k.padEnd(18)} ${String(ms).padStart(5)} ms ${kb[k] === undefined ? "" : `${String(kb[k]).padStart(6)} KB`}${base[k] ? `  (baseline ${base[k]} ms)` : ""}`,
  );
for (const n of logNotes) console.log(`  note: ${n}`);
if (BUSY)
  console.log(`  note: the machine is busy (load ${LOAD.toFixed(1)} on ${cpus().length} cores), so drift from the baseline is noted, not judged; the hard lines still fail.`);
for (const n of busyNotes) console.log(`  note (busy): ${n}`);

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
    kb,
    lines: lines.length || undefined,
    ok: problems.length === 0 && lines.length === 0,
    busy: BUSY || undefined,
  }) + "\n",
);

if (lines.length) {
  console.error(
    "check:speed failed, line in the sand (no baseline accepts it):\n" +
      lines.map((p) => `  ${p}`).join("\n"),
  );
  process.exit(1);
}
if (update && BUSY) {
  console.error(`check:speed: not updating the baseline at load ${LOAD.toFixed(1)}; numbers read slow now. Retry when the load falls.`);
  process.exit(1);
} else if (update) {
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
