#!/usr/bin/env node
/**
 * tfl-kit test check, before a release (any npm project with vitest):
 *   - runs every vitest test with line coverage over the app's own source;
 *   - counts the test pyramid: unit, integration (files matching
 *     tests.json "integration", default *.integration.test.* or an
 *     integration/ folder) and end-to-end (Playwright's --list, when the
 *     repo has it; run them too with --e2e, which needs the app's server);
 *   - reports line coverage against Google's bands (60% acceptable, 75%
 *     commendable, 90% exemplary: "Code Coverage Best Practices", Google
 *     Testing Blog, 2020) and the pyramid's shape (many unit, fewer
 *     integration, a few end-to-end); both reported, never failing.
 * Each run adds a line to tests-log.jsonl.
 *
 *   npm run check:tests
 *   npm run check:tests -- --update   record today's coverage (at a release)
 *   npm run check:tests -- --e2e      also run the end-to-end tests
 *
 * Plain Node, no project imports; needs @vitest/coverage-v8 at vitest's
 * version.
 * Lines in the sand (Rob, 2026-12-14). Fixed here in the kit, the same in
 * every repo; no baseline or --update accepts them:
 *   - every test passes (and every end-to-end test, with --e2e);
 *   - line coverage never falls below the last recorded release (more than
 *     0.1 point, for rounding). --update only ever raises the mark.
 * Source of truth: ~/Projects/tfl/studio/kit. Vendored per repo by
 * install.mjs; don't edit the copy.
 */
import { execSync, spawnSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, relative } from "node:path";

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
const CONFIG = `${DIR}/tests.json`;
const BASELINE = `${DIR}/tests-baseline.json`;
const LOG = `${LOGS}/tests-log.jsonl`;
const cfg = existsSync(CONFIG) ? JSON.parse(readFileSync(CONFIG, "utf8")) : {};
/** The app's own source, measured whether a test loads it or not. */
const INCLUDE = cfg.include ?? ["src/**/*.{ts,tsx,js,jsx,mjs}"];
const EXCLUDE = cfg.exclude ?? [];
const INTEGRATION = new RegExp(
  cfg.integration ?? "(\\.integration\\.test\\.|/integration/)",
);
/** Google's bands for line coverage. */
const BANDS = [
  [90, "exemplary"],
  [75, "commendable"],
  [60, "acceptable"],
  [0, "below acceptable"],
];
/** Rounding room on the coverage line, in points. */
const SLACK = 0.1;
const update = process.argv.includes("--update");
const e2eRun = process.argv.includes("--e2e");
const has = (m) => existsSync(join("node_modules", m, "package.json"));

if (!has("@vitest/coverage-v8")) {
  console.error(
    "check:tests needs @vitest/coverage-v8 at vitest's version: npm i -D @vitest/coverage-v8@<vitest version>",
  );
  process.exit(1);
}

// 1. Unit and integration: vitest, with coverage
const tmp = mkdtempSync(join(tmpdir(), "tfl-tests-"));
const results = join(tmp, "results.json");
const args = [
  "vitest",
  "run",
  "--reporter=json",
  `--outputFile=${results}`,
  "--coverage.enabled",
  "--coverage.provider=v8",
  "--coverage.reporter=json-summary",
  `--coverage.reportsDirectory=${join(tmp, "coverage")}`,
  ...INCLUDE.map((g) => `--coverage.include=${g}`),
  ...EXCLUDE.map((g) => `--coverage.exclude=${g}`),
];
spawnSync("npx", args, { stdio: ["ignore", "ignore", "inherit"] });
if (!existsSync(results)) {
  console.error("check:tests failed: vitest gave no results");
  process.exit(1);
}
const run = JSON.parse(readFileSync(results, "utf8"));
const summaryFile = join(tmp, "coverage", "coverage-summary.json");
const lines = existsSync(summaryFile)
  ? JSON.parse(readFileSync(summaryFile, "utf8")).total.lines
  : null;
rmSync(tmp, { recursive: true, force: true });

const layer = { unit: 0, integration: 0, e2e: 0 };
const failed = [];
for (const f of run.testResults ?? []) {
  const file = relative(process.cwd(), f.name);
  const n = f.assertionResults?.length ?? 0;
  layer[INTEGRATION.test(file) ? "integration" : "unit"] += n;
  for (const a of f.assertionResults ?? [])
    if (a.status === "failed") failed.push(`${file}: ${a.fullName}`);
  // a file that failed to load has no tests to name
  if (f.status === "failed" && !n) failed.push(`${file}: did not run`);
}

// 2. End-to-end: Playwright, counted; run only with --e2e
let e2eFailed = 0;
const e2eKnown = has("@playwright/test") && hasPlaywrightConfig();
if (e2eKnown) {
  try {
    const out = execSync("npx playwright test --list", {
      stdio: ["ignore", "pipe", "ignore"],
    }).toString();
    layer.e2e = Number(out.match(/Total: (\d+) tests?/)?.[1] ?? 0);
  } catch {}
  if (e2eRun) {
    const r = spawnSync("npx", ["playwright", "test"], { stdio: "inherit" });
    if (r.status !== 0) e2eFailed = 1;
  }
}
function hasPlaywrightConfig() {
  return ["ts", "js", "mjs", "cjs"].some((x) =>
    existsSync(`playwright.config.${x}`),
  );
}

// 3. Coverage against the last release
const pct = lines ? Math.round(lines.pct * 10) / 10 : null;
const mark = existsSync(BASELINE)
  ? JSON.parse(readFileSync(BASELINE, "utf8")).lines
  : null;
const fell = pct !== null && mark != null && pct < mark - SLACK;
const band = pct === null ? null : BANDS.find(([b]) => pct >= b)[1];
/** The pyramid's shape: wider at the bottom. */
const shape =
  layer.e2e > layer.unit
    ? "ice-cream cone (more end-to-end than unit)"
    : layer.integration === 0 && layer.e2e > 0
      ? "no middle (unit and end-to-end, no integration)"
      : layer.unit >= layer.integration && layer.integration >= layer.e2e
        ? "pyramid"
        : "uneven";

let commit = "";
try {
  commit = execSync("git rev-parse --short HEAD", {
    stdio: ["ignore", "pipe", "ignore"],
  })
    .toString()
    .trim();
} catch {}
const ok = failed.length === 0 && !e2eFailed && !fell;
appendFileSync(
  LOG,
  JSON.stringify({
    date: new Date().toISOString().slice(0, 10),
    commit,
    tests: layer.unit + layer.integration,
    failed: failed.length,
    ...layer,
    e2eRun: e2eRun || undefined,
    e2eFailed: e2eFailed || undefined,
    lines: pct,
    mark,
    band,
    shape,
    baselined: (update && ok) || undefined,
    ok,
  }) + "\n",
);

console.log(
  `check:tests: ${layer.unit} unit, ${layer.integration} integration, ${layer.e2e} end-to-end${e2eKnown && !e2eRun ? " (counted, not run)" : ""}: ${shape}`,
);
if (pct !== null)
  console.log(
    `  line coverage ${pct}% (${lines.covered} of ${lines.total} lines): ${band} by Google's bands${mark != null ? `; last release ${mark}%` : ""}`,
  );
if (!ok) {
  for (const f of failed.slice(0, 20))
    console.error(`check:tests failed, line in the sand: ${f}`);
  if (failed.length > 20) console.error(`  and ${failed.length - 20} more`);
  if (e2eFailed)
    console.error("check:tests failed, line in the sand: end-to-end tests");
  if (fell)
    console.error(
      `check:tests failed, line in the sand: line coverage fell from ${mark}% to ${pct}%`,
    );
  if (update) console.error("Nothing written to the baseline.");
  process.exit(1);
}
if (update && pct !== null && (mark == null || pct > mark)) {
  writeFileSync(BASELINE, JSON.stringify({ lines: pct }, null, 2) + "\n");
  console.log(`check:tests: coverage mark ${pct}% written to ${BASELINE}`);
} else console.log("check:tests: nothing new");
