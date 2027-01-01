/**
 * How much memory `next dev` takes over one short, fixed session: three rounds
 * of the same pages in a real browser, a content edit and a component edit
 * (both put back), then a quiet spell. Written to compare one setting with
 * another (dev-server-smaller), and to check the figure after a Next upgrade.
 *
 *   node ~/Dev/studio/kit/heavy.mjs run myrtle "next dev" -- \
 *     node scripts/check/dev-memory.mjs baseline
 *
 * In a worktree, set TURBOPACK_ROOT to the main checkout first.
 *
 * It starts its own server on :3020 from a cold cache and stops it after.
 * It reads the physical footprint (macOS `footprint`), never RSS: most of the
 * server is compressed or swapped, so RSS says 0.5 GB for a 4 GB process.
 */
import { execFileSync, spawn } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const label = process.argv[2] ?? "run";
const out = process.argv[3];
const MARKER = `Edited ${label}`;
const PORT = 3020;
const BASE = `http://127.0.0.1:${PORT}`;
const QUIET_S = 60;
const PAGES = [
  "/",
  "/read/genesis",
  "/read/hebrews/open/run-the-race",
  "/bible/gen/1",
  "/bible/matt/5",
  "/reference/abba",
  "/glossary",
  "/deep-dives/abraham",
  "/paths/abraham",
  "/path/in-the-beginning",
  "/atlas",
  "/journey",
  "/eras",
];
const CONTENT = {
  file: "content/reference/abba.json",
  page: "/reference/abba",
  from: "Aramaic for “father.” Jesus prays",
};
const COMPONENT = {
  file: "src/components/shell/site-footer.tsx",
  page: "/glossary",
  from: "How we built this",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MB = { B: 1 / 1048576, KB: 1 / 1024, MB: 1, GB: 1024 };

/** The server's own process: the one listening on the port. */
function serverPid() {
  try {
    return execFileSync(
      "/usr/sbin/lsof",
      ["-nP", `-tiTCP:${PORT}`, "-sTCP:LISTEN"],
      { encoding: "utf8" },
    )
      .trim()
      .split("\n")[0];
  } catch {
    return "";
  }
}

function footprint(pid) {
  const text = execFileSync("/usr/bin/footprint", ["-p", pid], {
    encoding: "utf8",
  });
  const size = (re) => {
    const m = text.match(re);
    return m ? Math.round(Number(m[1]) * MB[m[2]]) : 0;
  };
  return {
    total: size(/phys_footprint: ([\d.]+) (\w+)/),
    peak: size(/phys_footprint_peak: ([\d.]+) (\w+)/),
    turbopack: size(/^\s*([\d.]+) (\w+).*IOAccelerator$/m),
    js: size(/^\s*([\d.]+) (\w+).*app-specific tag 16$/m),
  };
}

/** A dev server already using this checkout's .next/dev: Next writes its pid in the lock. */
function devServerHere() {
  try {
    const { pid } = JSON.parse(readFileSync(".next/dev/lock", "utf8"));
    process.kill(pid, 0);
    return pid;
  } catch {
    return null;
  }
}

if (serverPid()) throw new Error(`Something already listens on :${PORT}`);
const other = devServerHere();
if (other)
  throw new Error(
    `This checkout's dev server is running (pid ${other}); stop it first, or measure in a worktree`,
  );
rmSync(".next/dev", { recursive: true, force: true });
const server = spawn(
  "npm",
  ["run", "dev", "--", "-H", "127.0.0.1", "-p", String(PORT)],
  { stdio: ["ignore", "pipe", "pipe"], detached: true },
);
let log = "";
for (const s of [server.stdout, server.stderr]) s.on("data", (d) => (log += d));

/** Files this run has edited: what they said before, and what it wrote. */
const edited = new Map();
/** Undoes this run's edits, never one somebody else made meanwhile. */
const putBack = () => {
  for (const [file, { before, wrote }] of edited) {
    if (readFileSync(file, "utf8") === wrote) writeFileSync(file, before);
    else
      console.error(
        `${file} was changed by someone else during the run: left as it is, so take out "${MARKER}" by hand`,
      );
  }
  edited.clear();
};
const stop = () => {
  putBack();
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch {}
};
for (const sig of ["SIGINT", "SIGTERM"])
  process.on(sig, () => (stop(), process.exit(1)));

const samples = [];
let browser, pid, timer;
try {
  for (let i = 0; i < 120 && !(pid = serverPid()); i++) await sleep(500);
  if (!pid) throw new Error(`The server never started:\n${log}`);
  const t0 = Date.now();
  const sample = () => {
    const now = serverPid();
    if (!now) return;
    pid = now; // a restarted server is a new process
    let size;
    try {
      size = footprint(pid);
    } catch {
      return; // it went between the two calls; the next sample finds the new one
    }
    const f = { s: Math.round((Date.now() - t0) / 1000), pid, ...size };
    samples.push(f);
    return f;
  };
  timer = setInterval(sample, 3000);

  browser = await chromium.launch();
  const page = await browser.newPage();
  const open = async (path) => {
    const at = Date.now();
    const res = await page.goto(BASE + path, {
      waitUntil: "load",
      timeout: 180_000,
    });
    const ms = Date.now() - at;
    if (res.status() !== 200) throw new Error(`${path}: ${res.status()}`);
    await page.waitForTimeout(700);
    return ms;
  };
  const round = async () => {
    const ms = [];
    for (const p of PAGES) ms.push(await open(p));
    return ms;
  };
  /** Edits the file, then reloads until the change shows; how long it took. */
  const edit = async (e) => {
    const before = readFileSync(e.file, "utf8");
    const wrote = before.replace(e.from, `${MARKER} ${e.from}`);
    if (wrote === before) throw new Error(`${e.file}: "${e.from}" is gone`);
    edited.set(e.file, { before, wrote });
    writeFileSync(e.file, wrote);
    const at = Date.now();
    for (;;) {
      await open(e.page);
      if ((await page.content()).includes(MARKER)) break;
      if (Date.now() - at > 60_000) throw new Error(`${e.file}: never showed`);
    }
    return Date.now() - at;
  };

  const first = await round();
  const again = [await round()];
  const shows = {
    content: await edit(CONTENT),
    component: await edit(COMPONENT),
  };
  putBack();
  again.push(await round());
  const busyEnd = samples.length;
  await page.goto("about:blank");
  await sleep(QUIET_S * 1000);
  const idle = sample();
  if (!idle) throw new Error("No reading after the quiet spell");
  const afterQuiet = await open("/read/genesis");
  const busy = samples.slice(0, busyEnd).map((s) => s.total);
  const sorted = [...busy].sort((a, b) => a - b);
  const later = again.flat().sort((a, b) => a - b);
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const result = {
    label,
    peak: Math.max(...samples.map((s) => s.peak)),
    busyMedian: sorted[sorted.length >> 1],
    idle,
    highs: {
      turbopack: Math.max(...samples.map((s) => s.turbopack)),
      js: Math.max(...samples.map((s) => s.js)),
    },
    firstVisitsMs: sum(first),
    laterMedianMs: later[later.length >> 1],
    laterSlowestMs: later.at(-1),
    afterQuietMs: afterQuiet,
    editShowsMs: shows,
    restarts: new Set(samples.map((s) => s.pid)).size - 1,
  };
  console.log(JSON.stringify(result, null, 2));
  if (out)
    writeFileSync(out, JSON.stringify({ result, first, again, samples, log }));
} catch (err) {
  console.error(log.slice(-3000));
  throw err;
} finally {
  clearInterval(timer);
  await browser?.close();
  stop();
}
