/**
 * LLM-assisted quiz check (build-time only; never runs in the app).
 *
 * Spec: every quiz answer cites a reference, and the correct answer must be
 * supportable from that passage. Claude reads the BSB text of each question's
 * `ref` (looked up locally) with the question, choices, marked answer and
 * explanation, and returns a structured verdict. The verdict is advice: it
 * never passes a question. Every question stays `review: "needed"` until a
 * human records a decision for its current content.
 *
 * Usage:
 *   npm run validate:quizzes -- --dry-run          count, estimate tokens and cost; no API calls
 *   npm run validate:quizzes                       check every question not already cached
 *   npm run validate:quizzes -- --book ruth        one book
 *   npm run validate:quizzes -- --quiz babel-quiz  one quiz
 *   npm run validate:quizzes -- --limit 5          bill at most 5 questions this run
 *
 * Output (commit these):
 *   reports/quiz-llm/<book>.json   one entry per question: verdict, flags, review state
 *   reports/quiz-llm/<book>.md     the same for people, flagged items first
 *
 * Caching: each entry stores a hash of the model, prompt version, question and
 * passage. A re-run reuses any matching entry from the existing reports, so it
 * bills only new or changed questions. A run with nothing to bill needs no key.
 *
 * Human decisions live in reports/quiz-llm/decisions.json (record them with
 * `npm run quiz:decide`, see quiz-decide.ts):
 *
 *   {
 *     "<quiz id>": {
 *       "<question id>": {
 *         "contentHash": "<the entry's contentHash>",
 *         "decision": "approved" | "rejected",
 *         "by": "<reviewer>",
 *         "date": "YYYY-MM-DD",
 *         "note": "optional"
 *       }
 *     }
 *   }
 *
 * A decision counts only while its contentHash matches the question's current
 * prompt, choices, answer, explanation and ref. Any edit makes it stale, and
 * the question goes back to `review: "needed"`.
 *
 * Credentials: if .env exists it is loaded with process.loadEnvFile(). The key
 * itself is never read, printed or logged here; the SDK picks it up.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { format as prettierFormat } from "prettier";
import { z } from "zod";
import { formatRef } from "../../src/lib/bible/reference";
import { getPassage } from "../../src/lib/bible/text-core";
import { loadContent, type Located } from "../../src/lib/content/load";
import type { Quiz } from "../../src/lib/content/schema";

export const MODEL = "claude-opus-5-5";
/** USD per million tokens for Claude Opus 5.5 (claude-api skill, shared/models.md, 2026-12). */
export const PRICE_PER_MTOK = { input: 4, output: 20 };
/** Bump when the instructions change, so cached verdicts are re-checked. */
export const PROMPT_VERSION = 1;
/** Dry-run guess per question: adaptive thinking at medium effort plus the JSON verdict. */
export const EST_OUTPUT_TOKENS_PER_QUESTION = 1500;
const MAX_TOKENS = 16000;
const CONCURRENCY = 3;
/** The SDK retries 429, 529 and other 5xx with exponential backoff and honours retry-after. */
const MAX_RETRIES = 6;
export const REPORT_DIR = join(process.cwd(), "reports/quiz-llm");

// ---------- the verdict ----------

export const LlmVerdict = z.object({
  verdict: z.enum(["supported", "unsupported", "ambiguous"]),
  answerSupported: z.boolean(),
  defensibleDistractors: z.array(z.number().int().nonnegative()),
  explanationConsistent: z.boolean(),
  notes: z.string(),
  suggestedFix: z.string().optional(),
});
export type LlmVerdict = z.infer<typeof LlmVerdict>;
const VERDICT_FORMAT = zodOutputFormat(LlmVerdict);

type Question = Quiz["questions"][number];
export type Item = {
  quiz: string;
  book: string;
  file: string;
  question: Question;
};

/** Parses and checks the model's JSON. Never throws. */
export function parseVerdict(
  text: string,
  q: Question,
): { ok: true; value: LlmVerdict } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "response is not valid JSON" };
  }
  const r = LlmVerdict.safeParse(raw);
  if (!r.success)
    return {
      ok: false,
      error: `response does not match the verdict schema: ${r.error.issues
        .map((i) => `${i.path.join(".") || "(root)"} ${i.message}`)
        .join("; ")}`,
    };
  const bad = r.data.defensibleDistractors.filter(
    (i) => i >= q.choices.length || i === q.answer,
  );
  if (bad.length)
    return {
      ok: false,
      error: `defensibleDistractors has indexes that are not wrong choices: ${bad.join(", ")}`,
    };
  const defensibleDistractors = [...new Set(r.data.defensibleDistractors)].sort(
    (a, b) => a - b,
  );
  return { ok: true, value: { ...r.data, defensibleDistractors } };
}

// ---------- prompt ----------

export const SYSTEM_PROMPT = `You check quiz questions for a Bible-reading app against the passage each question cites.

Judge only from the passage text you are given (Berean Standard Bible). Do not use other Scripture, tradition, commentaries or general knowledge, even when you know them to be true. If the passage alone does not establish the marked answer, it is not supported.

Report:
- verdict: "supported" if the passage clearly supports the marked answer and only that answer; "unsupported" if it does not support the marked answer; "ambiguous" if it supports the marked answer only partly, or also supports a wrong choice, or the prompt can be read more than one way.
- answerSupported: whether the passage supports the marked answer.
- defensibleDistractors: zero-based indexes of the WRONG choices that the passage also supports. Never include the marked answer's index. Use [] when none.
- explanationConsistent: whether the explanation agrees with the passage (accurate wording, no claims the passage does not make).
- notes: one or two short sentences for a human reviewer. Cite verse numbers.
- suggestedFix: only when something should change, a short concrete fix (a rewritten prompt, choice or explanation). Omit it otherwise.`;

/** The passage as numbered BSB verses. */
export function passageFor(ref: string): string {
  return getPassage("BSB", ref)
    .map(
      (v) =>
        `${v.chapter}:${v.verse} ${v.omitted ? "[verse omitted in the BSB]" : v.text}`,
    )
    .join("\n");
}

export function buildPrompt(item: Item): string {
  const q = item.question;
  return [
    `<passage ref="${formatRef(q.ref)}" translation="BSB">`,
    passageFor(q.ref),
    `</passage>`,
    ``,
    `<question>`,
    `Prompt: ${q.prompt}`,
    `Choices:`,
    ...q.choices.map((c, i) => `  [${i}] ${c}`),
    `Marked answer: [${q.answer}] ${q.choices[q.answer]}`,
    `Explanation shown after answering: ${q.explanation}`,
    `</question>`,
    ``,
    `Judge this question only from the passage above.`,
  ].join("\n");
}

const sha = (value: unknown, len = 16) =>
  createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex")
    .slice(0, len);

/** What a decision is bound to: the question as a learner sees it. */
export function contentHash(q: Question): string {
  const { prompt, choices, answer, explanation, ref } = q;
  return sha({ prompt, choices, answer, explanation, ref });
}

/** What a cached verdict is bound to: model, instructions, question and passage text. */
export function cacheKey(item: Item): string {
  return sha(
    {
      model: MODEL,
      promptVersion: PROMPT_VERSION,
      system: SYSTEM_PROMPT,
      user: buildPrompt(item),
    },
    32,
  );
}

export function messageParams(
  item: Item,
): Anthropic.MessageCreateParamsNonStreaming {
  return {
    model: MODEL,
    max_tokens: MAX_TOKENS,
    thinking: { type: "adaptive" },
    output_config: { effort: "medium", format: VERDICT_FORMAT },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildPrompt(item) }],
  };
}

// ---------- calling the model ----------

/** Injectable so tests can use a fake; the real one wraps client.messages.create. */
export type CreateMessage = (
  params: Anthropic.MessageCreateParamsNonStreaming,
) => Promise<Anthropic.Message>;

type Usage = { input_tokens: number; output_tokens: number };
type Outcome =
  | { status: "checked"; result: LlmVerdict; usage: Usage }
  | { status: "error"; error: string; usage?: Usage };

/** Errors that mean no request can succeed; the run stops instead of marking every question. */
export class FatalApiError extends Error {}

export async function checkQuestion(
  item: Item,
  call: CreateMessage,
): Promise<Outcome> {
  let msg: Anthropic.Message;
  try {
    msg = await call(messageParams(item));
  } catch (e) {
    if (
      e instanceof Anthropic.AuthenticationError ||
      e instanceof Anthropic.PermissionDeniedError
    )
      throw new FatalApiError(
        `the API refused the credential (${e.status}). Check \`ant auth status\` or ANTHROPIC_API_KEY in .env.`,
      );
    if (e instanceof Anthropic.APIError)
      return {
        status: "error",
        error: `API error ${e.status ?? "(no status)"}: ${e.name}`,
      };
    return { status: "error", error: `request failed: ${(e as Error).name}` };
  }
  const usage = {
    input_tokens: msg.usage?.input_tokens ?? 0,
    output_tokens: msg.usage?.output_tokens ?? 0,
  };
  if (msg.stop_reason === "refusal")
    return { status: "error", error: "the model declined (refusal)", usage };
  if (msg.stop_reason === "max_tokens")
    return {
      status: "error",
      error: "response was cut off (max_tokens)",
      usage,
    };
  const text = msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const parsed = parseVerdict(text, item.question);
  return parsed.ok
    ? { status: "checked", result: parsed.value, usage }
    : { status: "error", error: parsed.error, usage };
}

async function pool<T, R>(
  items: T[],
  size: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < items.length) {
      const i = next++;
      try {
        out[i] = await fn(items[i], i);
      } catch (e) {
        failed = true; // stop the other workers from starting new requests
        throw e;
      }
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, worker),
  );
  return out;
}

// ---------- decisions ----------

export const Decision = z.object({
  contentHash: z.string().min(8),
  decision: z.enum(["approved", "rejected"]),
  by: z.string().min(1),
  date: z.iso.date(),
  note: z.string().optional(),
});
export type Decision = z.infer<typeof Decision>;
export const Decisions = z.record(z.string(), z.record(z.string(), Decision));
export type Decisions = z.infer<typeof Decisions>;

export const decisionsFile = (dir = REPORT_DIR) => join(dir, "decisions.json");

export function loadDecisions(dir = REPORT_DIR): Decisions {
  const file = decisionsFile(dir);
  if (!existsSync(file)) return {};
  return Decisions.parse(JSON.parse(readFileSync(file, "utf8")));
}

// ---------- reports ----------

export type Entry = {
  quiz: string;
  question: string;
  file: string;
  ref: string;
  prompt: string;
  choices: string[];
  answer: number;
  contentHash: string;
  cacheKey: string;
  status: "checked" | "error" | "not-run";
  model?: string;
  checkedAt?: string;
  usage?: Usage;
  result?: LlmVerdict;
  error?: string;
  flagged: boolean;
  flags: string[];
  /** Only a current human decision changes this; an LLM verdict never does. */
  review: "needed" | "approved" | "rejected";
  decision?: Decision;
  /** A decision recorded for earlier content of this question; ignored. */
  staleDecision?: Decision;
};

export type BookReport = {
  $comment: string;
  book: string;
  model: string;
  promptVersion: number;
  summary: Record<
    | "questions"
    | "flagged"
    | "reviewNeeded"
    | "approved"
    | "rejected"
    | "errors"
    | "notRun",
    number
  >;
  questions: Entry[];
};

type Cached = Pick<Entry, "result" | "model" | "checkedAt" | "usage">;

/** Every checked entry in the existing reports, by cache key. */
export function loadCache(dir = REPORT_DIR): Map<string, Cached> {
  const cache = new Map<string, Cached>();
  if (!existsSync(dir)) return cache;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json") || f === "decisions.json") continue;
    let report: BookReport;
    try {
      report = JSON.parse(readFileSync(join(dir, f), "utf8"));
    } catch {
      continue;
    }
    for (const e of report.questions ?? []) {
      if (e.status !== "checked" || !e.result) continue;
      cache.set(e.cacheKey, {
        result: e.result,
        model: e.model,
        checkedAt: e.checkedAt,
        usage: e.usage,
      });
    }
  }
  return cache;
}

export function flagsFor(
  e: Pick<Entry, "status" | "result" | "error">,
  q: Question,
): string[] {
  if (e.status === "not-run") return ["not checked yet"];
  if (e.status === "error" || !e.result) return [`check failed: ${e.error}`];
  const r = e.result;
  const flags: string[] = [];
  if (r.verdict !== "supported") flags.push(`verdict is ${r.verdict}`);
  if (!r.answerSupported)
    flags.push("the passage does not support the marked answer");
  for (const i of r.defensibleDistractors)
    flags.push(`wrong choice [${i}] "${q.choices[i]}" is also supported`);
  if (!r.explanationConsistent)
    flags.push("the explanation does not match the passage");
  return flags;
}

export function quizItems(quizzes: Located<Quiz>[]): Item[] {
  return quizzes.flatMap((quiz) =>
    quiz.questions.map((question) => ({
      quiz: quiz.id,
      book: quiz.book,
      file: quiz.file,
      question,
    })),
  );
}

export type Selection = { book?: string; quiz?: string; limit?: number };

export type Plan = {
  /** Every question in the books this run rewrites. */
  items: Item[];
  /** Questions that match the filters. */
  selected: Item[];
  /** Selected questions with no cached verdict, capped by --limit. */
  toCall: Item[];
  cached: number;
};

export function planRun(
  quizzes: Located<Quiz>[],
  sel: Selection,
  cache: Map<string, Cached>,
): Plan {
  const all = quizItems(quizzes);
  const selected = all.filter(
    (i) =>
      (!sel.book || i.book === sel.book) && (!sel.quiz || i.quiz === sel.quiz),
  );
  const books = new Set(selected.map((i) => i.book));
  const uncached = selected.filter((i) => !cache.has(cacheKey(i)));
  return {
    items: all.filter((i) => books.has(i.book)),
    selected,
    toCall: sel.limit === undefined ? uncached : uncached.slice(0, sel.limit),
    cached: selected.length - uncached.length,
  };
}

export function estimate(plan: Plan) {
  const schemaChars = JSON.stringify(VERDICT_FORMAT.schema).length;
  const inputTokens = plan.toCall.reduce(
    (n, i) =>
      n +
      Math.ceil(
        (SYSTEM_PROMPT.length + buildPrompt(i).length + schemaChars) / 4,
      ),
    0,
  );
  const outputTokens = plan.toCall.length * EST_OUTPUT_TOKENS_PER_QUESTION;
  const cost =
    (inputTokens * PRICE_PER_MTOK.input +
      outputTokens * PRICE_PER_MTOK.output) /
    1e6;
  return { inputTokens, outputTokens, cost };
}

const today = () => new Date().toLocaleDateString("en-CA");

export async function executePlan(
  plan: Plan,
  opts: {
    cache: Map<string, Cached>;
    decisions: Decisions;
    call?: CreateMessage;
    now?: () => string;
    concurrency?: number;
    log?: (line: string) => void;
  },
): Promise<BookReport[]> {
  const now = opts.now ?? today;
  const fresh = new Map<Item, Outcome>();
  if (plan.toCall.length) {
    if (!opts.call) throw new Error("questions need checking but no client");
    const call = opts.call;
    let done = 0;
    await pool(plan.toCall, opts.concurrency ?? CONCURRENCY, async (item) => {
      const outcome = await checkQuestion(item, call);
      fresh.set(item, outcome);
      opts.log?.(
        `[${++done}/${plan.toCall.length}] ${item.quiz}/${item.question.id}: ${
          outcome.status === "checked" ? outcome.result.verdict : outcome.error
        }`,
      );
    });
  }

  const byBook = new Map<string, Entry[]>();
  for (const item of plan.items) {
    const q = item.question;
    const key = cacheKey(item);
    const hash = contentHash(q);
    const base = {
      quiz: item.quiz,
      question: q.id,
      file: item.file,
      ref: q.ref,
      prompt: q.prompt,
      choices: q.choices,
      answer: q.answer,
      contentHash: hash,
      cacheKey: key,
    };
    let checked: Pick<
      Entry,
      "status" | "model" | "checkedAt" | "usage" | "result" | "error"
    >;
    const outcome = fresh.get(item);
    const hit = opts.cache.get(key);
    if (outcome?.status === "checked")
      checked = {
        status: "checked",
        model: MODEL,
        checkedAt: now(),
        usage: outcome.usage,
        result: outcome.result,
      };
    else if (outcome)
      checked = {
        status: "error",
        model: MODEL,
        checkedAt: now(),
        usage: outcome.usage,
        error: outcome.error,
      };
    else if (hit) checked = { status: "checked", ...hit };
    else checked = { status: "not-run" };

    const flags = flagsFor(checked, q);
    const d = opts.decisions[item.quiz]?.[q.id];
    const current = d && d.contentHash === hash ? d : undefined;
    const entry: Entry = {
      ...base,
      ...checked,
      flagged: flags.length > 0,
      flags,
      review: current ? current.decision : "needed",
      ...(current ? { decision: current } : {}),
      ...(d && !current ? { staleDecision: d } : {}),
    };
    const list = byBook.get(item.book) ?? [];
    list.push(entry);
    byBook.set(item.book, list);
  }

  return [...byBook].map(([book, questions]) => ({
    $comment:
      "Generated by `npm run validate:quizzes`. Do not edit: record human decisions in decisions.json (`npm run quiz:decide`). An LLM verdict never passes a question.",
    book,
    model: MODEL,
    promptVersion: PROMPT_VERSION,
    summary: {
      questions: questions.length,
      flagged: questions.filter((e) => e.flagged).length,
      reviewNeeded: questions.filter((e) => e.review === "needed").length,
      approved: questions.filter((e) => e.review === "approved").length,
      rejected: questions.filter((e) => e.review === "rejected").length,
      errors: questions.filter((e) => e.status === "error").length,
      notRun: questions.filter((e) => e.status === "not-run").length,
    },
    questions,
  }));
}

export function renderMarkdown(r: BookReport): string {
  const s = r.summary;
  const block = (e: Entry) => {
    const lines = [
      `### ${e.quiz} / ${e.question} (${formatRef(e.ref)})`,
      ``,
      `${e.prompt}`,
      ``,
      ...e.choices.map(
        (c, i) => `- ${i === e.answer ? "**[answer]** " : ""}[${i}] ${c}`,
      ),
      ``,
    ];
    if (e.result) lines.push(`- Verdict: ${e.result.verdict}`);
    if (e.flags.length) lines.push(`- Flags: ${e.flags.join("; ")}`);
    if (e.result?.notes) lines.push(`- Notes: ${e.result.notes}`);
    if (e.result?.suggestedFix)
      lines.push(`- Suggested fix: ${e.result.suggestedFix}`);
    lines.push(
      `- Review: ${e.review}${
        e.decision
          ? ` by ${e.decision.by} on ${e.decision.date}${e.decision.note ? ` (${e.decision.note})` : ""}`
          : ""
      }`,
    );
    if (e.staleDecision)
      lines.push(
        `- An earlier decision (${e.staleDecision.decision}, ${e.staleDecision.date}) is stale: the question changed since.`,
      );
    lines.push(`- File: \`${e.file}\`, content hash \`${e.contentHash}\``, ``);
    return lines.join("\n");
  };
  const flagged = r.questions.filter((e) => e.flagged && e.review === "needed");
  const clean = r.questions.filter((e) => !e.flagged && e.review === "needed");
  const reviewed = r.questions.filter((e) => e.review !== "needed");
  const section = (title: string, list: Entry[]) =>
    list.length ? [`## ${title} (${list.length})`, ``, ...list.map(block)] : [];
  return [
    `# Quiz check: ${r.book}`,
    ``,
    `Generated by \`npm run validate:quizzes\` with ${r.model}. The verdicts are advice only. Every question needs a human decision, recorded with \`npm run quiz:decide\`.`,
    ``,
    `${s.questions} questions: ${s.flagged} flagged, ${s.reviewNeeded} awaiting review, ${s.approved} approved, ${s.rejected} rejected, ${s.errors} failed checks, ${s.notRun} not checked yet.`,
    ``,
    ...section("Flagged, awaiting review", flagged),
    ...section("Not flagged, awaiting review", clean),
    ...section("Reviewed", reviewed),
  ]
    .join("\n")
    .trimEnd()
    .concat("\n");
}

export async function writeReports(reports: BookReport[], dir = REPORT_DIR) {
  mkdirSync(dir, { recursive: true });
  for (const r of reports) {
    const json = await prettierFormat(JSON.stringify(r), { parser: "json" });
    await writeFile(join(dir, `${r.book}.json`), json);
    await writeFile(join(dir, `${r.book}.md`), renderMarkdown(r));
  }
}

// ---------- credentials ----------

export const MISSING_CREDENTIAL = `No Anthropic credential found, so nothing was sent.
Either sign in with \`ant auth login\` and re-run with ANTHROPIC_PROFILE=default,
or put ANTHROPIC_API_KEY=... in .env (it is gitignored).
Use --dry-run to see the question count and cost first.`;

/** Loads .env if present; throws if no credential is configured. Never reads or prints the key. */
export function ensureCredentials(
  env: Record<string, string | undefined> = process.env,
  envFile = join(process.cwd(), ".env"),
) {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  if (env.ANTHROPIC_API_KEY || env.ANTHROPIC_PROFILE) return;
  throw new Error(MISSING_CREDENTIAL);
}

// ---------- CLI ----------

export async function main(argv = process.argv.slice(2)) {
  const { values } = parseArgs({
    args: argv,
    options: {
      book: { type: "string" },
      quiz: { type: "string" },
      limit: { type: "string" },
      "dry-run": { type: "boolean", default: false },
    },
  });
  const limit = values.limit === undefined ? undefined : Number(values.limit);
  if (limit !== undefined && !(Number.isInteger(limit) && limit >= 0))
    throw new Error("--limit takes a whole number");

  const { content, issues } = loadContent();
  const errors = issues.filter((i) => i.level === "error");
  if (errors.length)
    throw new Error(
      `content has ${errors.length} error(s); fix them first (npm run validate)`,
    );

  const cache = loadCache();
  const plan = planRun(
    content.quizzes,
    { book: values.book, quiz: values.quiz, limit },
    cache,
  );
  if (!plan.selected.length)
    throw new Error("no quiz questions match the filters");

  const books = new Set(plan.selected.map((i) => i.book));
  const quizzes = new Set(plan.selected.map((i) => i.quiz));
  console.log(
    `${plan.selected.length} questions in ${quizzes.size} quizzes across ${books.size} books (${[...books].join(", ")})`,
  );
  console.log(
    `${plan.cached} cached, ${plan.selected.length - plan.cached} need checking, ${plan.toCall.length} will be sent this run${limit !== undefined ? ` (--limit ${limit})` : ""}`,
  );

  if (values["dry-run"]) {
    const est = estimate(plan);
    console.log(
      `Estimated tokens (chars/4 in; ${EST_OUTPUT_TOKENS_PER_QUESTION} out per question, thinking included): ${est.inputTokens.toLocaleString("en-US")} input, ${est.outputTokens.toLocaleString("en-US")} output`,
    );
    console.log(
      `Estimated cost at ${MODEL} prices ($${PRICE_PER_MTOK.input} in / $${PRICE_PER_MTOK.output} out per MTok): $${est.cost.toFixed(2)}`,
    );
    console.log("Dry run: no API calls were made and no files were written.");
    return;
  }

  let call: CreateMessage | undefined;
  if (plan.toCall.length) {
    ensureCredentials();
    const client = new Anthropic({ maxRetries: MAX_RETRIES });
    call = (params) => client.messages.create(params);
  }
  const reports = await executePlan(plan, {
    cache,
    decisions: loadDecisions(),
    call,
    log: console.log,
  });
  await writeReports(reports);
  for (const r of reports) {
    const s = r.summary;
    console.log(
      `reports/quiz-llm/${r.book}.{json,md}: ${s.questions} questions, ${s.flagged} flagged, ${s.reviewNeeded} need review, ${s.errors} failed`,
    );
  }
  if (reports.some((r) => r.summary.errors)) process.exitCode = 1;
}

if (import.meta.filename === process.argv[1])
  main().catch((e: Error) => {
    console.error(e.message);
    process.exit(1);
  });
