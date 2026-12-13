/**
 * /tfl/design-system is the full inventory (Rob, 2026-12-13): every visual component in
 * src/components shows there. Fails when an exported component is neither
 * rendered by src/app/tfl/design-system (directly, or inside something it renders) nor
 * named in scripts/check/design-inventory.json:
 *   notVisual: providers, recorders and helpers with nothing to see, with why;
 *   backlog:   gaps from before the rule, to work off. It only shrinks: once a
 *              listed component reaches /tfl/design-system, its entry must go.
 * Runs in the pre-commit hook and in npm run check.
 * Usage: npm run check:design  (--list prints what /tfl/design-system covers)
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "../..");
const COMPONENTS = join(ROOT, "src/components");
const DESIGN = join(ROOT, "src/app/tfl/design-system");
const ALLOW = join(import.meta.dirname, "design-inventory.json");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return /\.tsx$/.test(name) && !/\.test\.tsx$/.test(name) ? [p] : [];
  });
}

/** Exported PascalCase functions and consts: the components. */
const EXPORT =
  /export\s+(?:default\s+)?(?:async\s+)?(?:function\s+|const\s+)([A-Z][A-Za-z0-9]*)/g;
const defined = new Map<string, string>(); // name -> file
const source = new Map<string, string>(); // file -> text
for (const f of files(COMPONENTS)) {
  const text = readFileSync(f, "utf8");
  source.set(f, text);
  for (const m of text.matchAll(EXPORT))
    if (/[a-z]/.test(m[1])) defined.set(m[1], f); // skip ALL_CAPS constants
}

const uses = (text: string) =>
  [...defined.keys()].filter((n) => new RegExp(`\\b${n}\\b`).test(text));

// Shown: named in a /tfl/design-system file, then everything those components' own files
// use, and so on (SiteHeader brings NavLinks with it).
const shown = new Set<string>();
const queue = files(DESIGN).flatMap((f) => uses(readFileSync(f, "utf8")));
while (queue.length) {
  const n = queue.pop()!;
  if (shown.has(n)) continue;
  shown.add(n);
  queue.push(...uses(source.get(defined.get(n)!)!));
}

const allow = JSON.parse(readFileSync(ALLOW, "utf8")) as {
  notVisual: Record<string, string>;
  backlog: string[];
};
const problems: string[] = [];
const missing = [...defined.keys()]
  .filter(
    (n) =>
      !shown.has(n) && !(n in allow.notVisual) && !allow.backlog.includes(n),
  )
  .sort();
for (const n of missing)
  problems.push(
    `${n} (${relative(ROOT, defined.get(n)!)}) is not on /tfl/design-system: add a specimen to src/app/tfl/design-system/page.dev.tsx in the same commit.`,
  );
for (const n of allow.backlog) {
  if (!defined.has(n))
    problems.push(`backlog lists ${n}, which no longer exists: remove it.`);
  else if (shown.has(n))
    problems.push(
      `${n} is on /tfl/design-system now: remove it from the backlog.`,
    );
}
for (const n of Object.keys(allow.notVisual))
  if (!defined.has(n))
    problems.push(`notVisual lists ${n}, which no longer exists: remove it.`);

if (process.argv.includes("--list")) console.log([...shown].sort().join("\n"));

if (problems.length) {
  console.error(`design inventory: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  - ${p}`);
  console.error("Allow file: scripts/check/design-inventory.json");
  process.exit(1);
}
console.log(
  `design inventory: ${shown.size} of ${defined.size} components on /tfl/design-system, ${allow.backlog.length} in the backlog.`,
);
