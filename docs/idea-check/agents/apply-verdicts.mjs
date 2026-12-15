// node apply-verdicts.mjs <verdicts.jsonl> <qwen-no.txt>: records each Sonnet verdict, and Qwen's overturns for the scorecard.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const [file, qwenFile] = process.argv.slice(2);
const seen = new Map();
for (const l of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
  const v = JSON.parse(l);
  seen.set(`${v.ref}|${v.pass}`, v); // last verdict wins
}
const qwenNo = new Set(
  readFileSync(qwenFile, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => l.split(" ")[0]),
);
let ok = 0,
  fail = 0,
  overturned = 0;
for (const v of seen.values()) {
  execFileSync(
    "npx",
    [
      "tsx",
      "scripts/idea-check/apply.ts",
      "verify",
      v.ref,
      "--pass",
      String(v.pass),
      v.ok ? "--ok" : "--fail",
      "--by",
      "sonnet",
      "--note",
      v.note,
    ],
    { stdio: "inherit" },
  );
  v.ok ? ok++ : fail++;
  if (qwenNo.has(v.ref)) {
    // Qwen said NO; it was wrong if the verifier says so, or (unsaid) if the fix passed.
    const o = v.qwenRight === false || (v.qwenRight == null && v.ok);
    if (o) overturned++;
    execFileSync("node", [
      `${process.env.HOME}/Dev/studio/hub/record.mjs`,
      "admin",
      JSON.stringify({
        item: "idea-check-apply",
        job: `sonnet check of qwen NO, pass ${v.pass} ${v.ref}`,
        model: "qwen3.5:9b",
        overturned: o,
      }),
    ]);
  }
}
console.log(
  `${ok} ok, ${fail} failed; Qwen overturned on ${overturned} of ${qwenNo.size}`,
);
