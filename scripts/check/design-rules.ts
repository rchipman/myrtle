/**
 * check:design, part two: the design rules a machine can see in src
 * (design-checks-strict, Rob 2026-12-14: "how do we keep design quality from
 * slipping? ... its my biggest worry really"). The rules are in
 * design-rules-lib.ts, each named in docs/design-system/RULES.md.
 *
 * Breaks from before the rule sit in design-rules-baseline.json as
 * "file | rule": { count, why }. It only shrinks, like the inventory backlog:
 * a new break fails, a file with more than its count fails, and a file with
 * fewer must lower its count (--shrink does that, never raising one).
 * `allowed` lists "file | rule" pairs where the break is the right call, with why.
 * Runs in the pre-commit hook and npm run check (no browser).
 *
 * Usage: npm run check:design  (tsx scripts/check/design-rules.ts [--shrink] [--list])
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { RULES, scan, type Finding, type RuleId } from "./design-rules-lib";

const ROOT = join(import.meta.dirname, "../..");
const BASELINE = join(import.meta.dirname, "design-rules-baseline.json");

type Entry = { count: number; why: string };
type Baseline = {
  $about?: string;
  allowed: Record<string, string>;
  backlog: Record<string, Entry>;
};

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(tsx?|css)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

const found = new Map<string, Finding[]>(); // "file | rule" -> findings
for (const f of files(join(ROOT, "src"))) {
  const path = relative(ROOT, f);
  for (const hit of scan(path, readFileSync(f, "utf8"))) {
    const key = `${path} | ${hit.rule}`;
    found.set(key, [...(found.get(key) ?? []), hit]);
  }
}

const base: Baseline = JSON.parse(readFileSync(BASELINE, "utf8"));
const args = process.argv.slice(2);
const problems: string[] = [];

for (const [key, hits] of found) {
  if (key in base.allowed) continue;
  const had = base.backlog[key];
  if (!had || hits.length > had.count) {
    const rule = key.split(" | ")[1] as RuleId;
    const over = had ? hits.slice(had.count) : hits;
    problems.push(
      `${key}: ${hits.length} (baseline ${had?.count ?? 0}). ${RULES[rule].rule} (RULES.md, ${RULES[rule].section})\n` +
        over
          .slice(0, 4)
          .map((h) => `    line ${h.line}: ${h.text}`)
          .join("\n"),
    );
  }
}
let shrunk = 0;
for (const [key, had] of Object.entries(base.backlog)) {
  const now = found.get(key)?.length ?? 0;
  if (now >= had.count) continue;
  if (args.includes("--shrink")) {
    if (now === 0) delete base.backlog[key];
    else had.count = now;
    shrunk++;
  } else
    problems.push(
      `${key}: down to ${now} from ${had.count}. Good: lower the baseline (npm run check:design -- --shrink).`,
    );
}
for (const key of Object.keys(base.allowed))
  if (!found.has(key))
    problems.push(`allowed lists ${key}, which no longer breaks: remove it.`);

if (shrunk) {
  writeFileSync(BASELINE, JSON.stringify(base, null, 2) + "\n");
  console.log(
    `design rules: lowered ${shrunk} baseline entr${shrunk === 1 ? "y" : "ies"}.`,
  );
}
if (args.includes("--list"))
  for (const [key, hits] of [...found].sort())
    console.log(`${key}: ${hits.map((h) => h.line).join(", ")}`);

const left = Object.values(base.backlog).reduce((n, e) => n + e.count, 0);
if (problems.length) {
  console.error(
    `design rules: ${problems.length} problem(s). Use the tokens, the data-tip tooltip, a filled lone button and the portrait ring (docs/design-system/RULES.md):`,
  );
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(
  `design rules: no new breaks (${left} known in ${Object.keys(base.backlog).length} file-rules to work off; ${Object.keys(base.allowed).length} allowed).`,
);
