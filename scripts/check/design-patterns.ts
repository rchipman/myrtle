/**
 * check:design, part three: the patterns catalogue (patterns-catalogue, Rob
 * 2026-12-16). Fails when a component under src/components/shell, progress or
 * myrtle has no line in docs/design-system/PATTERNS.md, when a job's specimen
 * isn't a section on /tfl/design-system, or when a Dos and don'ts pair cites
 * a rule RULES.md no longer holds. The logic is in
 * src/app/tfl/design-system/patterns-doc.ts.
 * Runs in the pre-commit hook and npm run check (no browser).
 * Usage: tsx scripts/check/design-patterns.ts
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { patternProblems } from "../../src/app/tfl/design-system/patterns-doc";

const ROOT = join(import.meta.dirname, "../..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const FOLDERS = ["shell", "progress", "myrtle"];
const EXPORT =
  /export\s+(?:default\s+)?(?:async\s+)?(?:function\s+|const\s+)([A-Z][A-Za-z0-9]*)/g;

/** Every .tsx under dir, nested folders too, as paths under src/components. */
function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? tsxFiles(join(dir, e.name))
      : /\.tsx$/.test(e.name) && !/\.test\./.test(e.name)
        ? [relative(join(ROOT, "src/components"), join(dir, e.name))]
        : [],
  );
}

const components = new Map<string, string[]>();
for (const folder of FOLDERS)
  for (const file of tsxFiles(join(ROOT, "src/components", folder))) {
    const text = read(`src/components/${file}`);
    const names = [...text.matchAll(EXPORT)]
      .map((m) => m[1])
      .filter((n) => /[a-z]/.test(n)); // skip ALL_CAPS constants
    if (names.length) components.set(file, names);
  }

const page = read("src/app/tfl/design-system/page.dev.tsx");
const sections = new Set(
  [...page.matchAll(/<Section\s+id="([\w-]+)"/g)].map((m) => m[1]),
);
const dos = [
  ...read("src/app/tfl/design-system/dos.tsx").matchAll(
    /rule:\s*"((?:[^"\\]|\\.)+)"/g,
  ),
].map((m) => JSON.parse(`"${m[1]}"`) as string);

const problems = patternProblems({
  patterns: read("docs/design-system/PATTERNS.md"),
  rules: read("docs/design-system/RULES.md"),
  components,
  sections,
  dos,
});
if (problems.length) {
  console.error(
    `check:design (patterns): ${problems.length} problem(s)\n` +
      problems.map((p) => `  ${p}`).join("\n"),
  );
  process.exit(1);
}
console.log(
  `check:design (patterns): ${components.size} component files on PATTERNS.md, ${dos.length} dos and don'ts pairs cite live rules.`,
);
