#!/usr/bin/env node
/**
 * Dependencies before a release (status item tfl-kit-deps):
 *   - known holes: npm audit; fails on any high or critical.
 *   - licences: every package the site ships (production dependencies, all
 *     the way down) must carry a licence on the allow list below; fails on
 *     one that is copyleft or unknown unless accepted in deps-baseline.json.
 *   - stale majors: packages a major version behind; reported, never fails.
 * Each run adds a line to docs/plans/deps-log.jsonl, shown on /tfl/kit.
 *
 *   npm run check:deps
 *   npm run check:deps -- --update   accept today's licence problems
 *
 * Plain Node, no project imports, so the TFL kit can carry it.
 */
import { execSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const BASELINE = "scripts/check/deps-baseline.json";
const LOG = "docs/plans/deps-log.jsonl";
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
    return JSON.parse(execSync(cmd, { stdio: ["ignore", "pipe", "ignore"] }));
  } catch (e) {
    return JSON.parse(e.stdout?.toString() || "{}");
  }
};

// 1. Known holes
const audit = npmJson("npm audit --json");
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
const paths = execSync("npm ls --omit=dev --all --parseable", {
  stdio: ["ignore", "pipe", "ignore"],
})
  .toString()
  .split("\n")
  .filter((p) => p && p !== process.cwd());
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
const freshOdd = odd.filter((o) => !known.has(o));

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
    Object.entries(holes)
      .filter(([k, n]) => k !== "total" && n)
      .map(([k, n]) => `${n} ${k}`)
      .join(", ") || "none"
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
const ok = update || (serious === 0 && freshOdd.length === 0);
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
    ok,
  }) + "\n",
);

if (update) {
  writeFileSync(BASELINE, JSON.stringify(odd, null, 2) + "\n");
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
