/**
 * Records a reviewer's decision on one quiz question in
 * reports/quiz-llm/decisions.json, bound to the question's current content
 * hash, then re-renders that book's report from the cache (no API calls).
 *
 *   npm run quiz:decide -- <quiz-id> <question-id> approve|reject --by <name> [--note "..."]
 *
 * "approve" means a human confirmed the marked answer is supported by the cited
 * passage. "reject" means the question needs a content fix; once the question is
 * edited its hash changes, the decision goes stale, and it needs review again.
 * The file format is documented at the top of quiz-llm.ts.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { loadContent } from "../../src/lib/content/load";
import {
  contentHash,
  decisionsFile,
  executePlan,
  loadCache,
  loadDecisions,
  planRun,
  REPORT_DIR,
  writeReports,
  type Decisions,
} from "./quiz-llm";

/** Returns a new decisions object with keys sorted, so the file diffs cleanly. */
export function withDecision(
  decisions: Decisions,
  quiz: string,
  question: string,
  decision: Decisions[string][string],
): Decisions {
  const next: Decisions = structuredClone(decisions);
  (next[quiz] ??= {})[question] = decision;
  const sorted = <T>(o: Record<string, T>) =>
    Object.fromEntries(
      Object.entries(o).sort(([a], [b]) => a.localeCompare(b)),
    );
  return sorted(
    Object.fromEntries(Object.entries(next).map(([k, v]) => [k, sorted(v)])),
  );
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { by: { type: "string" }, note: { type: "string" } },
  });
  const [quizId, questionId, verb] = positionals;
  if (
    !quizId ||
    !questionId ||
    !["approve", "reject"].includes(verb) ||
    !values.by
  )
    throw new Error(
      'usage: npm run quiz:decide -- <quiz-id> <question-id> approve|reject --by <name> [--note "..."]',
    );

  const { content } = loadContent();
  const quiz = content.quizzes.find((q) => q.id === quizId);
  const question = quiz?.questions.find((q) => q.id === questionId);
  if (!quiz || !question)
    throw new Error(`no question ${quizId}/${questionId} in content/`);

  const decisions = withDecision(loadDecisions(), quizId, questionId, {
    contentHash: contentHash(question),
    decision: verb === "approve" ? "approved" : "rejected",
    by: values.by,
    date: new Date().toLocaleDateString("en-CA"),
    ...(values.note ? { note: values.note } : {}),
  });
  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(decisionsFile(), JSON.stringify(decisions, null, 2) + "\n");

  // Re-render the book's report from cached verdicts only.
  const cache = loadCache();
  const plan = planRun(content.quizzes, { book: quiz.book }, cache);
  await writeReports(
    await executePlan({ ...plan, toCall: [] }, { cache, decisions }),
  );
  console.log(
    `${quizId}/${questionId}: ${verb === "approve" ? "approved" : "rejected"} by ${values.by}; reports/quiz-llm/${quiz.book}.{json,md} updated`,
  );
}

if (import.meta.filename === process.argv[1])
  main().catch((e: Error) => {
    console.error(e.message);
    process.exit(1);
  });
