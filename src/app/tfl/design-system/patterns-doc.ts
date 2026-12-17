/**
 * Reads docs/design-system/PATTERNS.md and RULES.md for /tfl/design-system's
 * Patterns and Dos and don'ts sections, and checks them for check:design
 * (patterns-catalogue, Rob 2026-12-16). Pure: callers pass the text in.
 */

export type Job = {
  job: string;
  /** What does it, in which file: the line's middle, as written. */
  body: string;
  pages: string;
  /** A section id on /tfl/design-system. */
  specimen: string;
};

export type JobGroup = { title: string; jobs: Job[] };

const JOB = /^- \*\*(.+?)\*\*: (.+) Pages: (.+?)\. Specimen: #([\w-]+)\.$/;
const INDEX = /^- `([\w/.-]+\.tsx)`: (.+?)\. /;

/** The Jobs section, by group, and any job line that doesn't parse. */
export function parseJobs(md: string): { groups: JobGroup[]; bad: string[] } {
  const groups: JobGroup[] = [];
  const bad: string[] = [];
  let inJobs = false;
  for (const line of md.split("\n")) {
    if (line.startsWith("## ")) inJobs = line === "## Jobs";
    if (!inJobs) continue;
    if (line.startsWith("### "))
      groups.push({ title: line.slice(4), jobs: [] });
    else if (line.startsWith("- ")) {
      const m = line.match(JOB);
      if (m && groups.length)
        groups[groups.length - 1].jobs.push({
          job: m[1],
          body: m[2],
          pages: m[3],
          specimen: m[4],
        });
      else bad.push(line.slice(0, 80));
    }
  }
  return { groups, bad };
}

/** Every component section: file (under src/components) → the names on its line. */
export function parseIndex(md: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const at = md.indexOf("\n## Every component");
  if (at < 0) return out;
  for (const line of md.slice(at).split("\n")) {
    const m = line.match(INDEX);
    if (m)
      out.set(
        m[1],
        [...m[2].matchAll(/`([A-Za-z0-9]+)`/g)].map((x) => x[1]),
      );
  }
  return out;
}

/** The RULES.md line holding `excerpt`, split into its rule and its why. */
export function ruleLine(
  rulesMd: string,
  excerpt: string,
): { rule: string; why?: string; section: string } | undefined {
  let section = "";
  for (const line of rulesMd.split("\n")) {
    if (line.startsWith("## ")) section = line.slice(3);
    if (!line.startsWith("- ") || !line.includes(excerpt)) continue;
    const text = line.slice(2);
    const why = text.match(
      /\*Why:\*\s*(.+?)\s*(?:\*From:\*|\*\*Held by|$)/,
    )?.[1];
    const rule = text.split(/\s*\*(?:Why|From):\*|\s*\*\*Held by/)[0].trim();
    return { rule, why, section };
  }
  return undefined;
}

/** What check:design reports for PATTERNS.md and the Dos and don'ts. */
export function patternProblems({
  patterns,
  rules,
  components,
  sections,
  dos,
}: {
  patterns: string;
  rules: string;
  /** Each file under the watched folders (e.g. "myrtle/button.tsx") → its exported components. */
  components: Map<string, string[]>;
  /** Section ids on /tfl/design-system. */
  sections: Set<string>;
  /** Each pair's rule excerpt. */
  dos: string[];
}): string[] {
  const problems: string[] = [];
  const index = parseIndex(patterns);
  for (const [file, names] of components) {
    const listed = index.get(file);
    if (!listed) {
      problems.push(
        `${file} (${names.join(", ")}) has no line in PATTERNS.md's Every component: add one naming its job.`,
      );
      continue;
    }
    const missing = names.filter((n) => !listed.includes(n));
    if (missing.length)
      problems.push(
        `${file}: ${missing.join(", ")} not named on its PATTERNS.md line.`,
      );
  }
  for (const file of index.keys())
    if (!components.has(file))
      problems.push(
        `PATTERNS.md lists ${file}, which has no components now: drop or fix its line.`,
      );
  const { groups, bad } = parseJobs(patterns);
  if (!groups.length) problems.push("PATTERNS.md has no Jobs section.");
  for (const b of bad)
    problems.push(
      `PATTERNS.md job line doesn't read as "- **job**: ... Pages: .... Specimen: #id.": ${b}`,
    );
  for (const g of groups)
    for (const j of g.jobs)
      if (!sections.has(j.specimen))
        problems.push(
          `PATTERNS.md "${j.job}": #${j.specimen} is not a section on /tfl/design-system.`,
        );
  for (const d of dos)
    if (!ruleLine(rules, d))
      problems.push(
        `Dos and don'ts pair cites "${d}", which no RULES.md rule line holds now: update the pair with the rule.`,
      );
  return problems;
}
