import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseIndex,
  parseJobs,
  patternProblems,
  ruleLine,
} from "../../src/app/tfl/design-system/patterns-doc";

const PATTERNS = `# Patterns

## Jobs

### Controls

- **The one action**: \`Button\` (myrtle/button.tsx), the filled ink pill. Pages: everywhere. Specimen: #buttons.

## Every component

### myrtle

- \`myrtle/button.tsx\`: \`Button\`, \`ButtonLink\`. The pill.
`;

const RULES = `## Buttons

- A lone or leading action is the filled ink pill. *Why:* one focal point. *From:* README. **Held by:** review
`;

const base = {
  patterns: PATTERNS,
  rules: RULES,
  components: new Map([["myrtle/button.tsx", ["Button", "ButtonLink"]]]),
  sections: new Set(["buttons"]),
  dos: ["A lone or leading action"],
};

describe("patterns catalogue check", () => {
  it("passes a catalogue that covers every component", () => {
    expect(patternProblems(base)).toEqual([]);
  });

  it("fails a component file with no line", () => {
    const components = new Map(base.components);
    components.set("myrtle/new-thing.tsx", ["NewThing"]);
    const problems = patternProblems({ ...base, components });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(
      /myrtle\/new-thing\.tsx \(NewThing\) has no line/,
    );
  });

  it("fails a component its file's line doesn't name", () => {
    const components = new Map([
      ["myrtle/button.tsx", ["Button", "ButtonLink", "IconButton"]],
    ]);
    expect(patternProblems({ ...base, components })).toEqual([
      "myrtle/button.tsx: IconButton not named on its PATTERNS.md line.",
    ]);
  });

  it("fails a line for a file that's gone, a missing specimen and a stale rule", () => {
    const problems = patternProblems({
      ...base,
      components: new Map(),
      sections: new Set(),
      dos: ["A rule that was dropped"],
    });
    expect(problems).toHaveLength(3);
  });

  it("fails a job line in the wrong shape", () => {
    const patterns = PATTERNS.replace(" Specimen: #buttons.", "");
    expect(patternProblems({ ...base, patterns })[0]).toMatch(/job line/);
  });

  it("splits a rule line into rule, why and section", () => {
    expect(ruleLine(RULES, "lone or leading")).toEqual({
      rule: "A lone or leading action is the filled ink pill.",
      why: "one focal point.",
      section: "Buttons",
    });
  });

  it("reads the real PATTERNS.md", () => {
    const md = readFileSync(
      join(import.meta.dirname, "../../docs/design-system/PATTERNS.md"),
      "utf8",
    );
    expect(parseJobs(md).bad).toEqual([]);
    expect(parseJobs(md).groups.length).toBeGreaterThan(5);
    expect(parseIndex(md).size).toBeGreaterThan(100);
  });
});
