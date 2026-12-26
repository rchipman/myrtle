#!/usr/bin/env node
/**
 * tfl-kit test check, before a release (vitest, jest or cargo):
 *   - runs every test with line coverage over the app's own source;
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
 * tests.json (in the checks folder, .tfl-kit.json -> checks.config):
 *   runner       "vitest" | "jest" | "cargo"; found from package.json and
 *                Cargo.toml when left out
 *   include      globs of the app's own source to measure (vitest, jest);
 *                required, there is no default (kit-honest-results)
 *   exclude      globs left out of coverage
 *   integration  a regex over test file paths
 *   dir          cargo: the crate folder (default src-tauri if there, else .)
 *
 * Results (kit/results.mjs): 0 pass, 1 fail, 3 not set up: no runner, no
 * include, no tests at all, or no coverage tool (vitest needs
 * @vitest/coverage-v8 at vitest's version, cargo needs cargo-llvm-cov).
 * Switch one off with a reason in .tfl-kit.json "off": "check:tests", or
 * "check:tests:coverage" to count tests without measuring them.
 *
 * Lines in the sand (Rob, 2026-12-14). Fixed here in the kit, the same in
 * every repo; no baseline or --update accepts them:
 *   - the test run exits 0 and every test passes (and every end-to-end
 *     test, with --e2e);
 *   - line coverage never falls below the last recorded release (more than
 *     0.1 point, for rounding). --update only ever raises the mark.
 * Plain Node, no project imports. Source of truth: ~/Dev/studio/kit.
 * Vendored per repo by install.mjs; don't edit the copy.
 */
import { execFileSync, execSync, spawnSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync, realpathSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { FAIL, NOT_SET_UP, PASS, notSetUp, offReasons } from "./results.mjs";

/** Google's bands for line coverage. */
const BANDS = [
  [90, "exemplary"],
  [75, "commendable"],
  [60, "acceptable"],
  [0, "below acceptable"],
];
/** Rounding room on the coverage line, in tenths of a point (compared as integers, never floats). */
const SLACK_TENTHS = 1;
const tenths = (x) => Math.round(x * 10);
export const RUNNERS = ["vitest", "jest", "cargo"];

/** Pure: which runner a repo uses. tests.json wins; then package.json, then Cargo.toml. */
export function pickRunner({ cfg = {}, pkg = {}, cargo = false }) {
  if (cfg.runner) return RUNNERS.includes(cfg.runner) ? cfg.runner : null;
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (deps.vitest) return "vitest";
  if (deps.jest || deps["jest-expo"]) return "jest";
  if (cargo) return "cargo";
  return null;
}

/**
 * Pure: unit and integration counts and failures from a vitest or jest JSON
 * report (the two share a shape). { unit, integration, failed: [] }.
 */
export function readReport(run, { cwd, integration }) {
  const out = { unit: 0, integration: 0, failed: [] };
  for (const f of run.testResults ?? []) {
    const file = relative(cwd, f.name);
    const all = f.assertionResults ?? [];
    // Only tests that ran count: skipped, pending and todo ones don't (Codex on kit-honest-results).
    out[integration.test(file) ? "integration" : "unit"] += all.filter((a) => a.status === "passed" || a.status === "failed").length;
    for (const a of all) if (a.status === "failed") out.failed.push(`${file}: ${a.fullName}`);
    // a file that failed to load has no tests to name
    if (f.status === "failed" && !all.length) out.failed.push(`${file}: did not run`);
  }
  return out;
}

/**
 * Pure: cargo test's text output. Integration is every binary under tests/;
 * the rest is unit. { unit, integration, failed: [] }.
 */
export function readCargo(text) {
  const out = { unit: 0, integration: 0, failed: [] };
  let kind = "unit";
  for (const line of String(text).split("\n")) {
    const run = line.match(/^\s*Running (?:unittests )?(\S+)/);
    if (run) kind = /(^|\/)tests\//.test(run[1]) ? "integration" : "unit";
    if (/^\s*Doc-tests\b/.test(line)) kind = "unit";
    const r = line.match(/^test result: \w+\. (\d+) passed; (\d+) failed/);
    if (r) out[kind] += Number(r[1]) + Number(r[2]);
    const bad = line.match(/^test (\S+) \.\.\. FAILED$/);
    if (bad) out.failed.push(bad[1]);
  }
  return out;
}

/** Pure: lines { total, covered, pct } from a json-summary (vitest, jest) or cargo llvm-cov --json. */
export function readCoverage(json) {
  if (json?.total?.lines) return json.total.lines;
  const t = json?.data?.[0]?.totals?.lines;
  return t ? { total: t.count, covered: t.covered, pct: t.percent } : null;
}

/** Pure: the pyramid's shape, wider at the bottom. */
export function shapeOf(layer) {
  return layer.e2e > layer.unit
    ? "ice-cream cone (more end-to-end than unit)"
    : layer.integration === 0 && layer.e2e > 0
      ? "no middle (unit and end-to-end, no integration)"
      : layer.unit >= layer.integration && layer.integration >= layer.e2e
        ? "pyramid"
        : "uneven";
}

/**
 * Pure: the verdict. A run that exited non-zero fails even when no test is
 * named; no tests at all is not set up; coverage the runner should have
 * written and didn't is a failure, never "no coverage line".
 */
export function judge({ exit, counts, failed, pct, mark, measured, e2eFailed = 0 }) {
  const total = counts.unit + counts.integration;
  const why = [];
  if (!total && !failed.length && exit === 0) return { code: NOT_SET_UP, why: ["the run found no tests"] };
  for (const f of failed) why.push(f);
  if (exit !== 0 && !failed.length) why.push(`the test run exited ${exit ?? "on a signal"} without naming a failed test`);
  if (e2eFailed) why.push("end-to-end tests");
  if (measured && pct == null) why.push("no coverage summary was written");
  if (pct != null && mark != null && tenths(pct) < tenths(mark) - SLACK_TENTHS) why.push(`line coverage fell from ${mark}% to ${pct}%`);
  return { code: why.length ? FAIL : PASS, why };
}

function main(argv) {
  const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
  process.chdir(root);
  const KIT = existsSync(".tfl-kit.json") ? (JSON.parse(readFileSync(".tfl-kit.json", "utf8")).checks ?? {}) : {};
  const DIR = KIT.config ?? "scripts/tfl-kit";
  // Logs may live outside the repo, in the studio (products/<id>/logs): ~ is home.
  const LOGS = (KIT.logs ?? "docs/tfl-kit").replace(/^~(?=\/)/, homedir());
  const CONFIG = `${DIR}/tests.json`;
  const BASELINE = `${DIR}/tests-baseline.json`;
  const cfg = existsSync(CONFIG) ? JSON.parse(readFileSync(CONFIG, "utf8")) : {};
  const pkg = existsSync("package.json") ? JSON.parse(readFileSync("package.json", "utf8")) : {};
  const crate = cfg.dir ?? (existsSync("src-tauri/Cargo.toml") ? "src-tauri" : ".");
  const off = offReasons(root);
  const stop = (name, how) => {
    const r = notSetUp({ name, how, off });
    (r.to === "out" ? console.log : console.error)(r.line);
    return r.code;
  };
  const runner = pickRunner({ cfg, pkg, cargo: existsSync(join(crate, "Cargo.toml")) });
  if (!runner)
    return stop("check:tests", cfg.runner ? `tests.json names runner "${cfg.runner}"; the kit runs ${RUNNERS.join(", ")}.` : "No vitest or jest in package.json and no Cargo.toml.");
  const INCLUDE = cfg.include ?? [];
  const EXCLUDE = cfg.exclude ?? [];
  const INTEGRATION = new RegExp(cfg.integration ?? "(\\.integration\\.test\\.|/integration/)");
  const update = argv.includes("--update");
  const e2eRun = argv.includes("--e2e");
  const has = (m) => existsSync(join("node_modules", m, "package.json"));
  const offCoverage = typeof off["check:tests:coverage"] === "string" && off["check:tests:coverage"].trim().length >= 5;

  if (runner !== "cargo" && !INCLUDE.length && !offCoverage)
    return stop("check:tests", `${CONFIG} has no "include": list the app's own source to measure (for example ["src/**/*.{ts,tsx}"]).`);
  const coverTool = runner === "vitest" ? has("@vitest/coverage-v8") : runner === "jest" ? true : spawnSync("cargo", ["llvm-cov", "--version"], { stdio: "ignore" }).status === 0;
  if (!coverTool && !offCoverage) {
    const how = runner === "vitest" ? "npm i -D @vitest/coverage-v8 at vitest's version." : "cargo install cargo-llvm-cov.";
    const code = stop("check:tests:coverage", `The coverage tool is missing: ${how}`);
    if (code) return code;
  }
  const measured = coverTool && !offCoverage;

  // 1. Unit and integration, with coverage
  const tmp = mkdtempSync(join(tmpdir(), "tfl-tests-"));
  const results = join(tmp, "results.json");
  const covDir = join(tmp, "coverage");
  let exit;
  let counts;
  let lines = null;
  if (runner === "cargo") {
    const env = { ...process.env };
    const shared = join(homedir(), "Dev", "cargo-targets");
    if (!env.CARGO_TARGET_DIR && existsSync(shared)) env.CARGO_TARGET_DIR = shared;
    const covJson = join(tmp, "llvm-cov.json");
    const args = measured ? ["llvm-cov", "--json", "--summary-only", `--output-path=${covJson}`, "--jobs", "1"] : ["test", "--jobs", "1"];
    // cargo writes its Running headings to stderr and the results to stdout: one stream keeps their order.
    const r = spawnSync("sh", ["-c", 'exec cargo "$@" 2>&1', "sh", ...args], { cwd: crate, env, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "inherit"] });
    process.stdout.write(r.stdout ?? "");
    exit = r.status;
    counts = readCargo(r.stdout);
    if (measured && existsSync(covJson)) lines = readCoverage(JSON.parse(readFileSync(covJson, "utf8")));
  } else {
    const args =
      runner === "vitest"
        ? [
            "vitest",
            "run",
            "--passWithNoTests",
            "--reporter=json",
            `--outputFile=${results}`,
            ...(measured
              ? [
                  "--coverage.enabled",
                  "--coverage.provider=v8",
                  "--coverage.reporter=json-summary",
                  `--coverage.reportsDirectory=${covDir}`,
                  ...INCLUDE.map((g) => `--coverage.include=${g}`),
                  ...EXCLUDE.map((g) => `--coverage.exclude=${g}`),
                ]
              : []),
          ]
        : [
            "jest",
            "--passWithNoTests",
            "--json",
            `--outputFile=${results}`,
            ...(measured
              ? [
                  "--coverage",
                  "--coverageReporters=json-summary",
                  `--coverageDirectory=${covDir}`,
                  ...INCLUDE.map((g) => `--collectCoverageFrom=${g}`),
                  ...EXCLUDE.map((g) => `--collectCoverageFrom=!${g}`),
                ]
              : []),
          ];
    const r = spawnSync("npx", args, { stdio: ["ignore", "ignore", "inherit"] });
    exit = r.status;
    if (!existsSync(results)) {
      rmSync(tmp, { recursive: true, force: true });
      console.error(`check:tests failed: ${runner} gave no results (exit ${r.status})`);
      return FAIL;
    }
    counts = readReport(JSON.parse(readFileSync(results, "utf8")), { cwd: root, integration: INTEGRATION });
    const summary = join(covDir, "coverage-summary.json");
    if (measured && existsSync(summary)) lines = readCoverage(JSON.parse(readFileSync(summary, "utf8")));
  }
  rmSync(tmp, { recursive: true, force: true });

  // 2. End-to-end: Playwright, counted; run only with --e2e
  const layer = { unit: counts.unit, integration: counts.integration, e2e: 0 };
  let e2eFailed = 0;
  const e2eKnown = has("@playwright/test") && ["ts", "js", "mjs", "cjs"].some((x) => existsSync(`playwright.config.${x}`));
  if (e2eKnown) {
    try {
      const out = execSync("npx playwright test --list", { stdio: ["ignore", "pipe", "ignore"] }).toString();
      layer.e2e = Number(out.match(/Total: (\d+) tests?/)?.[1] ?? 0);
    } catch {}
    if (e2eRun && spawnSync("npx", ["playwright", "test"], { stdio: "inherit" }).status !== 0) e2eFailed = 1;
  }

  // 3. Coverage against the last release
  const pct = lines ? Math.round(lines.pct * 10) / 10 : null;
  const mark = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, "utf8")).lines : null;
  const verdict = judge({ exit, counts: layer, failed: counts.failed, pct, mark, measured, e2eFailed });
  const band = pct === null ? null : BANDS.find(([b]) => pct >= b)[1];
  const shape = shapeOf(layer);
  let commit = "";
  try {
    commit = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {}
  const ok = verdict.code === PASS;
  mkdirSync(LOGS, { recursive: true });
  appendFileSync(
    `${LOGS}/tests-log.jsonl`,
    JSON.stringify({
      date: new Date().toISOString().slice(0, 10),
      commit,
      runner,
      exit,
      tests: layer.unit + layer.integration,
      failed: counts.failed.length,
      ...layer,
      e2eRun: e2eRun || undefined,
      e2eFailed: e2eFailed || undefined,
      lines: pct,
      mark,
      band,
      shape,
      baselined: (update && ok) || undefined,
      result: ok ? "pass" : verdict.code === NOT_SET_UP ? "not set up" : "fail",
      ok,
    }) + "\n",
  );

  console.log(
    `check:tests (${runner}): ${layer.unit} unit, ${layer.integration} integration, ${layer.e2e} end-to-end${e2eKnown && !e2eRun ? " (counted, not run)" : ""}: ${shape}`,
  );
  if (pct !== null)
    console.log(`  line coverage ${pct}% (${lines.covered} of ${lines.total} lines): ${band} by Google's bands${mark != null ? `; last release ${mark}%` : ""}`);
  else if (!measured) console.log(`  line coverage not measured (off: ${off["check:tests:coverage"] ?? "no coverage tool"})`);
  if (verdict.code === NOT_SET_UP) return stop("check:tests", `${verdict.why[0]}: write tests, or point tests.json at them.`);
  if (!ok) {
    for (const f of verdict.why.slice(0, 20)) console.error(`check:tests failed, line in the sand: ${f}`);
    if (verdict.why.length > 20) console.error(`  and ${verdict.why.length - 20} more`);
    if (update) console.error("Nothing written to the baseline.");
    return FAIL;
  }
  if (update && pct !== null && (mark == null || pct > mark)) {
    writeFileSync(BASELINE, JSON.stringify({ lines: pct }, null, 2) + "\n");
    console.log(`check:tests: coverage mark ${pct}% written to ${BASELINE}`);
  } else console.log("check:tests: nothing new");
  return PASS;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) process.exit(main(process.argv.slice(2)));
