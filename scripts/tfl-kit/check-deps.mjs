#!/usr/bin/env node
/**
 * tfl-kit dependency check, before a release (npm, and cargo where there is a
 * Cargo.lock):
 *   - known holes in what ships: npm audit --omit=dev and cargo audit; fails
 *     on any high or critical advisory (every RustSec advisory) not accepted
 *     in deps-accept.json. Holes only in dev tools are reported, never failing
 *     (kit-honest-results: a gate that can't go green gets ignored).
 *   - licences: every package the site ships (production dependencies, all
 *     the way down) must carry a licence on the allow list below; fails on
 *     one that is copyleft or unknown unless accepted in deps-baseline.json.
 *   - stale majors, with --report: packages a major version behind (a
 *     network call, for the weekly pass); never fails.
 * Each run adds a line to deps-log.jsonl.
 *
 *   npm run check:deps
 *   npm run check:deps -- --report
 *   npm run check:deps -- --accept GHSA-xxxx-xxxx-xxxx --reason "pinned by Expo 55" [--until 2027-01-31]
 *        accepts one advisory until a date (default 30 days); past it, it fails again
 *   npm run check:deps -- --accept <package> --reason "LGPL, linked not bundled"
 *        accepts one package's odd licence
 *
 * Accepts live in the checks folder (.tfl-kit.json -> checks.config):
 *   deps-accept.json    [{ "advisory": "GHSA-…", "reason": "…", "until": "2027-01-31" }]
 *   deps-baseline.json  [{ "licence": "name: LGPL-3.0", "reason": "…" }] (old
 *                       entries are bare "name: licence" strings, still read)
 *
 * Results (kit/results.mjs): 0 pass, 1 fail, 3 not set up (a Cargo.lock and no
 * cargo-audit installed). Switch the cargo part off with a reason in
 * .tfl-kit.json "off": { "check:deps:cargo": "<why>" }.
 *
 * Lines in the sand (Rob, 2026-12-14), from published practice. Fixed here
 * in the kit, the same in every repo:
 *   - no known hole rated high or critical (CVSS 7.0 and up) in a shipped
 *     package, unless accepted with a reason and a date it is looked at again;
 *   - no strong copyleft or source-available licence on a shipped package
 *     (GPL, AGPL, SSPL, BUSL, Commons Clause, CC non-commercial or
 *     no-derivatives), never accepted: the "restricted" and "forbidden" bands
 *     most licence policies use. Weak copyleft (LGPL, MPL) or an unknown
 *     licence can be accepted with a reason.
 * Plain Node, no project imports. Source of truth: ~/Dev/studio/kit.
 * Vendored per repo by install.mjs; don't edit the copy.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";
import { FAIL, NOT_SET_UP, PASS, notSetUp, offReasons } from "./results.mjs";

/** Permissive licences: anything else is looked at by a person. */
export const ALLOWED = new Set([
  "MIT",
  "MIT-0",
  "ISC",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "Apache-2.0",
  "0BSD",
  "CC0-1.0",
  "CC-BY-4.0",
  "Unlicense",
  "BlueOak-1.0.0",
  "Python-2.0",
  "Zlib",
]);
/** Lines in the sand: see the header. */
export const FORBIDDEN = /(^|[^L])GPL|AGPL|SSPL|BUSL|Commons-Clause|CC-BY-N[CD]/i;
const SERIOUS = new Set(["high", "critical"]);
export const ADVISORY = /^(GHSA|RUSTSEC|CVE)-/i;
const DAY = 864e5;

export const licenceOk = (raw) => {
  if (!raw) return false;
  const expr = String(raw).replace(/[()]/g, "").trim();
  if (/ OR /i.test(expr)) return expr.split(/ OR /i).some(licenceOk);
  if (/ AND /i.test(expr)) return expr.split(/ AND /i).every(licenceOk);
  return ALLOWED.has(expr);
};

/** Pure: the advisory id from an npm audit "via" entry: the GHSA id in its url, else its source number. */
const advisoryId = (v) => v.url?.match(/GHSA-[\w-]+/i)?.[0] ?? String(v.source ?? v.url ?? v.title);

/**
 * Pure: high and critical advisories in an npm audit --json report, one per
 * advisory: [{ id, pkg, severity, title }]. A package listed only because a
 * dependency of it is vulnerable (via holds a name) adds nothing of its own.
 */
export function npmAdvisories(audit) {
  const seen = new Map();
  for (const [pkg, v] of Object.entries(audit?.vulnerabilities ?? {}))
    for (const via of v.via ?? []) {
      if (typeof via !== "object" || !SERIOUS.has(via.severity)) continue;
      const id = advisoryId(via);
      if (!seen.has(id)) seen.set(id, { id, pkg: via.name ?? pkg, severity: via.severity, title: via.title ?? "" });
    }
  return [...seen.values()];
}

/** Pure: advisories from cargo audit --json: [{ id, pkg, severity, title }]. */
export function cargoAdvisories(report) {
  return (report?.vulnerabilities?.list ?? []).map((v) => ({
    id: v.advisory?.id ?? "?",
    pkg: v.package?.name ?? v.advisory?.package ?? "?",
    severity: v.advisory?.cvss ? "scored" : "unscored",
    title: v.advisory?.title ?? "",
  }));
}

/**
 * Pure: which accepts hold today. One counts with an advisory id, a reason in
 * words and an until date not yet past. { live: Map id->entry, expired, bad }.
 */
export function readAccepts(list, today) {
  const out = { live: new Map(), expired: [], bad: [] };
  for (const a of Array.isArray(list) ? list : []) {
    if (!a?.advisory || !(String(a.reason ?? "").trim().length >= 5) || !/^\d{4}-\d{2}-\d{2}$/.test(a.until ?? "")) out.bad.push(a);
    else if (a.until < today) out.expired.push(a);
    else out.live.set(String(a.advisory).toUpperCase(), a);
  }
  return out;
}

/**
 * Pure: the gate over advisories. shipped and cargo block unless accepted;
 * the full audit's extras are dev-only, reported. { blocking, accepted, devOnly }.
 */
export function gateHoles({ shipped, all = [], cargo = [], accepts }) {
  const ids = new Set(shipped.map((a) => a.id));
  const blocking = [];
  const accepted = [];
  for (const a of [...shipped, ...cargo]) (accepts.live.has(a.id.toUpperCase()) ? accepted : blocking).push(a);
  return { blocking, accepted, devOnly: all.filter((a) => !ids.has(a.id)) };
}

/** Pure: an accepted licence entry's key, from a string (old) or { licence, reason }. */
const licenceKey = (e) => (typeof e === "string" ? e : e?.licence);

/** Pure: add one accept, replacing an older one for the same key. */
export function addAccept(list, entry, key) {
  return [...(Array.isArray(list) ? list : []).filter((e) => key(e) !== key(entry)), entry];
}

const flag = (argv, name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const readJson = (p, fallback) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : fallback);

/** npm exits non-zero when it finds something; the JSON is still there. */
const npmJson = (args) => {
  const r = spawnSync("npm", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 28 });
  try {
    return JSON.parse(r.stdout || "{}");
  } catch {
    return {};
  }
};

/**
 * The shipped tree: production and optional dependencies, all the way down,
 * found the way Node finds them (node_modules here, then each folder up).
 * Installed peers count too, as npm ls counts them. Not npm ls: in a worktree whose node_modules is a link to the main
 * checkout's, npm calls every dev package extraneous and every nested one
 * missing, so its list is wrong both ways. Keyed name@version, so two versions
 * of one package are two rows.
 */
function shippedTree(from) {
  const paths = [];
  const seen = new Set();
  const find = (name, at) => {
    for (let dir = at; ; dir = dirname(dir)) {
      const p = join(dir, "node_modules", name);
      if (existsSync(join(p, "package.json"))) return p;
      if (dir === dirname(dir)) return null;
    }
  };
  const walk = (dir) => {
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    for (const name of Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies, ...pkg.peerDependencies })) {
      const p = find(name, dir);
      if (!p) continue; // optional or a peer, and not installed
      const real = realpathSync(p);
      if (seen.has(real)) continue;
      seen.add(real);
      paths.push(real);
      walk(real);
    }
  };
  walk(from);
  const shipped = new Map();
  for (const p of paths) {
    const f = join(p, "package.json");
    if (!existsSync(f)) continue;
    const pkg = JSON.parse(readFileSync(f, "utf8"));
    const lic = pkg.license?.type ?? pkg.license ?? pkg.licenses?.map((l) => l.type ?? l).join(" OR ");
    shipped.set(`${pkg.name}@${pkg.version}`, { name: pkg.name, lic });
  }
  return shipped;
}

function main(argv) {
  let root = process.cwd();
  try {
    root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {}
  process.chdir(root);
  const KIT = readJson(".tfl-kit.json", {}).checks ?? {};
  const DIR = KIT.config ?? "scripts/tfl-kit";
  // Logs may live outside the repo, in the studio (products/<id>/logs): ~ is home.
  const LOGS = (KIT.logs ?? "docs/tfl-kit").replace(/^~(?=\/)/, homedir());
  const BASELINE = `${DIR}/deps-baseline.json`;
  const ACCEPTS = `${DIR}/deps-accept.json`;
  const today = new Date().toISOString().slice(0, 10);
  const off = offReasons(root);

  // Accepting one thing, with a reason: the only way anything is accepted.
  const accept = flag(argv, "accept");
  if (accept) {
    const reason = String(flag(argv, "reason") ?? "").trim();
    if (reason.length < 5) {
      console.error('check:deps: --accept needs --reason "<why, in words>"');
      return 2;
    }
    mkdirSync(DIR, { recursive: true });
    if (ADVISORY.test(accept)) {
      const until = flag(argv, "until") ?? new Date(Date.now() + 30 * DAY).toISOString().slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(until) || until < today) {
        console.error("check:deps: --until is a date from today on, YYYY-MM-DD");
        return 2;
      }
      const entry = { advisory: accept.toUpperCase(), reason, until, accepted: today };
      writeFileSync(ACCEPTS, JSON.stringify(addAccept(readJson(ACCEPTS, []), entry, (e) => e.advisory), null, 2) + "\n");
      console.log(`check:deps: ${entry.advisory} accepted until ${until} in ${ACCEPTS}`);
      return PASS;
    }
    const rows = [...shippedTree(root).values()].filter((r) => r.name === accept);
    if (!rows.length) {
      console.error(`check:deps: ${accept} is not a shipped package (nor a GHSA-, RUSTSEC- or CVE- advisory id)`);
      return 2;
    }
    const odd = rows.filter((r) => !licenceOk(r.lic));
    if (!odd.length) {
      console.log(`check:deps: ${accept}'s licence is on the allow list; nothing to accept`);
      return PASS;
    }
    if (odd.some((r) => FORBIDDEN.test(r.lic ?? ""))) {
      console.error(`check:deps: ${accept}'s licence (${odd[0].lic}) is a line in the sand; it can't be accepted`);
      return FAIL;
    }
    let list = readJson(BASELINE, []);
    for (const r of odd) list = addAccept(list, { licence: `${r.name}: ${r.lic ?? "no licence"}`, reason, accepted: today }, licenceKey);
    writeFileSync(BASELINE, JSON.stringify(list, null, 2) + "\n");
    console.log(`check:deps: ${accept} (${odd[0].lic ?? "no licence"}) accepted in ${BASELINE}`);
    return PASS;
  }
  if (argv.includes("--update")) {
    console.error('check:deps: --update no longer accepts everything at once. Accept one thing with a reason: --accept <advisory id | package> --reason "<why>"');
    return 2;
  }

  // 1. Known holes: what ships fails, dev tools are reported
  const hasNpm = existsSync("package.json");
  const shippedAudit = hasNpm ? npmJson(["audit", "--json", "--omit=dev"]) : null;
  const fullAudit = hasNpm ? npmJson(["audit", "--json"]) : null;
  // No metadata means the audit didn't run (offline, registry error): that is
  // a failure, never "no holes".
  const audited = !hasNpm || Boolean(shippedAudit.metadata?.vulnerabilities);
  const lock = ["Cargo.lock", "src-tauri/Cargo.lock"].find((p) => existsSync(p));
  let cargo = [];
  let cargoState = lock ? "ran" : "none";
  if (lock) {
    const r = spawnSync("cargo", ["audit", "--json", "-f", lock], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 });
    try {
      cargo = cargoAdvisories(JSON.parse(r.stdout));
    } catch {
      cargoState = /no such (sub)?command|not installed|ENOENT/i.test(`${r.stderr}${r.error?.code ?? ""}`) ? "missing" : "failed";
    }
  }
  // Nothing to audit is not "no holes" (Codex on kit-honest-results).
  if (!hasNpm && !lock) {
    const r = notSetUp({ name: "check:deps", how: "There is no package.json and no Cargo.lock (or src-tauri/Cargo.lock), so there is nothing to audit; generate the lockfile.", off });
    (r.to === "out" ? console.log : console.error)(r.line);
    return r.code;
  }
  // A missing cargo-audit is settled before the log, so the log never records a pass the release refuses.
  const cargoOff = cargoState === "missing" ? notSetUp({ name: "check:deps:cargo", how: `${lock} is here and cargo-audit isn't installed: cargo install cargo-audit.`, off }) : null;
  const accepts = readAccepts(readJson(ACCEPTS, []), today);
  const holes = gateHoles({ shipped: npmAdvisories(shippedAudit), all: npmAdvisories(fullAudit), cargo, accepts });

  // 2. Licences of everything the site ships
  const shipped = hasNpm ? shippedTree(root) : new Map();
  const known = new Set(readJson(BASELINE, []).map(licenceKey));
  const odd = [...new Set([...shipped.values()].filter((r) => !licenceOk(r.lic)).map((r) => `${r.name}: ${r.lic ?? "no licence"}`))].sort();
  const forbidden = odd.filter((o) => FORBIDDEN.test(o.split(": ").slice(1).join(": ")));
  const freshOdd = odd.filter((o) => forbidden.includes(o) || !known.has(o));

  // 3. Stale majors, only with --report (a network call nobody gates on)
  let behind = null;
  if (argv.includes("--report") && hasNpm)
    behind = Object.entries(npmJson(["outdated", "--json"]))
      .filter(([, v]) => v.current && v.latest && Number(v.latest.split(".")[0]) > Number(v.current.split(".")[0]))
      .map(([name, v]) => `${name} ${v.current} → ${v.latest}`)
      .sort();

  const list = (xs) => xs.map((a) => `${a.id} in ${a.pkg} (${a.severity})${a.title ? `: ${a.title}` : ""}`).join("\n    ");
  console.log(
    `  known holes in what ships: ${!audited ? "npm audit did not run (offline or a registry error), so unknown" : holes.blocking.length ? `${holes.blocking.length}\n    ${list(holes.blocking)}` : "none"}`,
  );
  if (holes.accepted.length)
    console.log(`  accepted: ${holes.accepted.length}\n    ${holes.accepted.map((a) => { const e = accepts.live.get(a.id.toUpperCase()); return `${a.id} until ${e.until}: ${e.reason}`; }).join("\n    ")}`);
  if (holes.devOnly.length) console.log(`  in dev tools only (reported, not failing): ${holes.devOnly.length}`);
  for (const a of accepts.expired) console.log(`  accept for ${a.advisory} ran out on ${a.until}: look at it again`);
  for (const a of accepts.bad) console.log(`  accept ${JSON.stringify(a)} needs advisory, reason and until; ignored`);
  if (lock) console.log(`  cargo audit (${lock}): ${cargoState === "ran" ? `${cargo.length} advisor${cargo.length === 1 ? "y" : "ies"}` : cargoState === "missing" ? "cargo-audit is not installed" : "did not run"}`);
  console.log(`  licences: ${shipped.size} shipped packages, ${odd.length} outside the allow list` + (odd.length ? `\n    ${odd.join("\n    ")}` : ""));
  if (behind) console.log(`  a major behind: ${behind.length}` + (behind.length ? `\n    ${behind.join("\n    ")}` : ""));

  let commit = "";
  try {
    commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {}
  const cargoBroken = cargoState === "failed";
  const clean = audited && !cargoBroken && holes.blocking.length === 0 && forbidden.length === 0 && freshOdd.length === 0;
  const ok = clean && !cargoOff?.code;
  mkdirSync(LOGS, { recursive: true });
  appendFileSync(
    `${LOGS}/deps-log.jsonl`,
    JSON.stringify({
      date: today,
      commit,
      holes: shippedAudit?.metadata?.vulnerabilities?.total ?? 0,
      serious: holes.blocking.length,
      accepted: holes.accepted.length,
      devOnly: holes.devOnly.length,
      cargo: lock ? cargoState : undefined,
      shipped: shipped.size,
      licences: odd.length,
      behind: behind?.length,
      audited,
      ok,
    }) + "\n",
  );

  if (!audited) {
    console.error("check:deps failed: npm audit did not run, so the known holes are unknown; run it again online");
    return FAIL;
  }
  if (!clean) {
    for (const a of holes.blocking)
      console.error(`check:deps failed, line in the sand: ${a.id} (${a.severity}) in ${a.pkg}. Fix it, or: npm run check:deps -- --accept ${a.id} --reason "<why>" --until <date>`);
    if (cargoBroken) console.error("check:deps failed: cargo audit ran but gave no report");
    for (const o of forbidden) console.error(`check:deps failed, line in the sand: licence ${o}`);
    for (const o of freshOdd.filter((x) => !forbidden.includes(x)))
      console.error(`check:deps failed: licence ${o}. Accept it with: npm run check:deps -- --accept ${o.split(": ")[0]} --reason "<why>"`);
    return FAIL;
  }
  if (cargoOff) {
    (cargoOff.to === "out" ? console.log : console.error)(cargoOff.line);
    if (cargoOff.code) return NOT_SET_UP;
  }
  console.log("check:deps: nothing new");
  return PASS;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) process.exit(main(process.argv.slice(2)));
