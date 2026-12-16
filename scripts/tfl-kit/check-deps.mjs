#!/usr/bin/env node
/**
 * tfl-kit dependency check, before a release (any npm project):
 *   - known holes: npm audit; fails on any high or critical.
 *   - licences: every package the site ships (production dependencies, all
 *     the way down) must carry a licence on the allow list below; fails on
 *     one that is copyleft or unknown unless accepted in deps-baseline.json.
 *   - stale majors: packages a major version behind; reported, never fails.
 * Each run adds a line to deps-log.jsonl.
 *
 *   npm run check:deps
 *   npm run check:deps -- --update   accept today's licence problems
 *
 * Plain Node, no project imports.
 * Lines in the sand (Rob, 2026-12-14), from published practice. Fixed here
 * in the kit, the same in every repo; no baseline or --update accepts them:
 *   - no known hole rated high or critical (CVSS 7.0 and up, npm audit's
 *     --audit-level=high) in any installed package;
 *   - no strong copyleft or source-available licence on a shipped package
 *     (GPL, AGPL, SSPL, BUSL, Commons Clause, CC non-commercial or
 *     no-derivatives): the "restricted" and "forbidden" bands most licence
 *     policies use. Weak copyleft (LGPL, MPL) or an unknown licence can be
 *     accepted with a reason.
 * Source of truth: ~/Dev/studio/kit. Vendored per repo by
 * install.mjs; don't edit the copy.
 */
import { execSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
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
const BASELINE = `${DIR}/deps-baseline.json`;
const LOG = `${LOGS}/deps-log.jsonl`;
/** Permissive licences: anything else is looked at by a person. */
const ALLOWED = new Set([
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
const update = process.argv.includes("--update");
const known = new Set(
  existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")) : [],
);

/** npm exits non-zero when it finds something; the JSON is still there. */
const npmJson = (cmd) => {
  try {
    return JSON.parse(
      execSync(cmd, {
        stdio: ["ignore", "pipe", "ignore"],
        maxBuffer: 1 << 28,
      }),
    );
  } catch (e) {
    return JSON.parse(e.stdout?.toString() || "{}");
  }
};

// 1. Known holes
const audit = npmJson("npm audit --json");
// No metadata means the audit didn't run (offline, registry error): that is
// a failure, never "no holes".
const audited = Boolean(audit.metadata?.vulnerabilities);
const holes = audit.metadata?.vulnerabilities ?? {};
const serious = (holes.high ?? 0) + (holes.critical ?? 0);

// 2. Licences of everything the site ships
const licenceOk = (raw) => {
  if (!raw) return false;
  const expr = String(raw).replace(/[()]/g, "").trim();
  if (/ OR /i.test(expr)) return expr.split(/ OR /i).some(licenceOk);
  if (/ AND /i.test(expr)) return expr.split(/ AND /i).every(licenceOk);
  return ALLOWED.has(expr);
};
/**
 * The shipped tree: production and optional dependencies, all the way down,
 * found the way Node finds them (node_modules here, then each folder up).
 * Installed peers count too, as npm ls counts them. Not npm ls: in a worktree whose node_modules is a link to the main
 * checkout's, npm calls every dev package extraneous and every nested one
 * missing, so its list is wrong both ways.
 */
const paths = [];
const seen = new Set();
const find = (name, from) => {
  for (let dir = from; ; dir = dirname(dir)) {
    const p = join(dir, "node_modules", name);
    if (existsSync(join(p, "package.json"))) return p;
    if (dir === dirname(dir)) return null;
  }
};
const walk = (dir) => {
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  for (const name of Object.keys({
    ...pkg.dependencies,
    ...pkg.optionalDependencies,
    ...pkg.peerDependencies,
  })) {
    const p = find(name, dir);
    if (!p) continue; // optional or a peer, and not installed
    const real = realpathSync(p);
    if (seen.has(real)) continue;
    seen.add(real);
    paths.push(real);
    walk(real);
  }
};
walk(process.cwd());
const shipped = new Map();
for (const p of paths) {
  const f = join(p, "package.json");
  if (!existsSync(f)) continue;
  const pkg = JSON.parse(readFileSync(f, "utf8"));
  const lic =
    pkg.license?.type ??
    pkg.license ??
    pkg.licenses?.map((l) => l.type ?? l).join(" OR ");
  shipped.set(pkg.name, lic);
}
const odd = [...shipped]
  .filter(([, lic]) => !licenceOk(lic))
  .map(([name, lic]) => `${name}: ${lic ?? "no licence"}`)
  .sort();
/** Lines in the sand: see the header. */
const FORBIDDEN = /(^|[^L])GPL|AGPL|SSPL|BUSL|Commons-Clause|CC-BY-N[CD]/i;
const forbidden = odd.filter((o) =>
  FORBIDDEN.test(o.split(": ").slice(1).join(": ")),
);
const freshOdd = odd.filter((o) => forbidden.includes(o) || !known.has(o));

// 3. Stale majors (report only)
const outdated = npmJson("npm outdated --json");
const behind = Object.entries(outdated)
  .filter(([, v]) => v.current && v.latest)
  .filter(
    ([, v]) => Number(v.latest.split(".")[0]) > Number(v.current.split(".")[0]),
  )
  .map(([name, v]) => `${name} ${v.current} → ${v.latest}`)
  .sort();

console.log(
  `  known holes: ${
    audited
      ? ""
      : "npm audit did not run (offline or a registry error), so unknown"
  }${
    Object.entries(holes)
      .filter(([k, n]) => k !== "total" && n)
      .map(([k, n]) => `${n} ${k}`)
      .join(", ") || (audited ? "none" : "")
  }`,
);
console.log(
  `  licences: ${shipped.size} shipped packages, ${odd.length} outside the allow list` +
    (odd.length ? `\n    ${odd.join("\n    ")}` : ""),
);
console.log(
  `  a major behind: ${behind.length}` +
    (behind.length ? `\n    ${behind.join("\n    ")}` : ""),
);

let commit = "";
try {
  commit = execSync("git rev-parse --short HEAD").toString().trim();
} catch {}
const ok =
  audited &&
  serious === 0 &&
  forbidden.length === 0 &&
  (update || freshOdd.length === 0);
appendFileSync(
  LOG,
  JSON.stringify({
    date: new Date().toISOString().slice(0, 10),
    commit,
    holes: holes.total ?? 0,
    serious,
    shipped: shipped.size,
    licences: odd.length,
    behind: behind.length,
    baselined: update || undefined,
    audited: audited || undefined,
    ok,
  }) + "\n",
);

if (!audited) {
  console.error(
    "check:deps failed: npm audit did not run, so the known holes are unknown; run it again online",
  );
  if (update) console.error("Nothing written to the baseline.");
  process.exit(1);
}

if (serious || forbidden.length) {
  if (serious)
    console.error(
      `check:deps failed, line in the sand: ${serious} high or critical hole(s); see npm audit`,
    );
  for (const o of forbidden)
    console.error(`check:deps failed, line in the sand: licence ${o}`);
  if (update) console.error("Nothing written to the baseline.");
  process.exit(1);
}
if (update) {
  writeFileSync(
    BASELINE,
    JSON.stringify(
      odd.filter((o) => !forbidden.includes(o)),
      null,
      2,
    ) + "\n",
  );
  console.log(
    `check:deps: ${odd.length} accepted licence(s) written to ${BASELINE}`,
  );
} else if (!ok) {
  if (serious)
    console.error(
      `check:deps failed: ${serious} high or critical hole(s); see npm audit`,
    );
  for (const o of freshOdd) console.error(`check:deps failed: licence ${o}`);
  process.exit(1);
} else console.log("check:deps: nothing new");
