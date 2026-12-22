/**
 * Narration keys both ways (narration-pipeline-checks): every voiced clip is
 * one a stop plays, every reading a deck shows has a lead-in, and every idea
 * clip's word light can follow its page. The stop scripts are the pages' own
 * code (server-only), so scripts/audio/narration-keys.ts runs apart under
 * the server condition and this turns its report into issues.
 *
 * An unplayed clip is an error (fix: narration-keys.ts <path> --prune); a
 * lead-in that isn't a reference too. A silent card and a word light under
 * 80% are warnings: the writer or the next voicing settles them.
 */
import { execFileSync } from "node:child_process";
import type { Issue } from "../../src/lib/content/load";
// (type only: the module itself needs the server condition)
import type { PathReport } from "../audio/narration-keys";

export function narrationKeyIssues(reports: PathReport[]): Issue[] {
  return reports.flatMap((r) => {
    const file = `data/audio/narration/${r.path}.json`;
    const lines = `content/paths/narration/${r.path}.json`;
    return [
      ...r.unplayed.map((k): Issue => ({
        file,
        path: k,
        level: "error",
        message: `voiced, but no stop plays it: prune with npx tsx --conditions=react-server scripts/audio/narration-keys.ts ${r.path} --prune`,
      })),
      ...r.leadIns.flatMap((g) => [
        ...g.unplaced.map((ref): Issue => ({
          file: lines,
          path: `stops.${g.stop}.leadIns`,
          level: "error",
          message: `lead-in "${ref}" isn't a reference, so it never plays`,
        })),
        ...g.unread.map((ref): Issue => ({
          file: lines,
          path: `stops.${g.stop}.leadIns`,
          level: "warning",
          message: `no lead-in reads ${ref}: its card is passed in silence`,
        })),
      ]),
      ...r.wordLight.map((w): Issue => ({
        file,
        path: w.key,
        level: "warning",
        message: `the word light matches ${Math.round(w.matched * 100)}% of the idea's words (under 80%): voice it again from the page's text`,
      })),
    ];
  });
}

export function checkNarrationKeys(root = process.cwd()): Issue[] {
  let out: string;
  try {
    out = execFileSync(
      "npx",
      [
        "tsx",
        "--conditions=react-server",
        "scripts/audio/narration-keys.ts",
        "--all",
        "--json",
      ],
      { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 },
    );
  } catch (e) {
    return [
      {
        file: "scripts/audio/narration-keys.ts",
        level: "error",
        message: `the narration key check didn't run: ${String((e as Error).message).slice(0, 300)}`,
      },
    ];
  }
  return narrationKeyIssues(JSON.parse(out) as PathReport[]);
}
