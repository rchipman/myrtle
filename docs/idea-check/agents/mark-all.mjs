// node mark-all.mjs <marks.json> <pass> [action] : marks each ref with its note (run from the worktree root).
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const [file, pass, action = "fixed"] = process.argv.slice(2);
const marks = JSON.parse(readFileSync(file, "utf8"));
let n = 0;
for (const [ref, note] of Object.entries(marks)) {
  execFileSync(
    "npx",
    [
      "tsx",
      "scripts/idea-check/apply.ts",
      "mark",
      ref,
      "--pass",
      pass,
      "--action",
      action,
      "--note",
      note,
      "--by",
      "opus",
    ],
    { stdio: "inherit" },
  );
  n++;
}
console.log(`${n} marked for pass ${pass}`);
