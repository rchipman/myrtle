import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { getPassage } from "../../src/lib/bible/text-core";
import type { Located } from "../../src/lib/content/load";
import type { Quiz } from "../../src/lib/content/schema";
import { withDecision } from "./quiz-decide";
import {
  buildPrompt,
  contentHash,
  ensureCredentials,
  estimate,
  executePlan,
  loadCache,
  MISSING_CREDENTIAL,
  MODEL,
  messageParams,
  parseVerdict,
  planRun,
  quizItems,
  renderMarkdown,
  writeReports,
  type CreateMessage,
  type Decisions,
  type LlmVerdict,
} from "./quiz-llm";

const QUIZ: Located<Quiz> = {
  id: "where-you-go-quiz",
  idea: "where-you-go",
  book: "ruth",
  file: "content/books/ruth/quizzes/where-you-go-quiz.json",
  status: "draft",
  questions: [
    {
      id: "q1",
      prompt: "What did Ruth say to Naomi about where she would go?",
      choices: ["Wherever you go, I will go", "I will return to Moab"],
      answer: 0,
      explanation: 'Ruth says, "wherever you go, I will go" (Ruth 1:16).',
      ref: "Ruth 1:16",
    },
    {
      id: "q2",
      prompt: "Where did Ruth say she would be buried?",
      choices: ["In Moab", "Where Naomi dies", "In Jerusalem"],
      answer: 1,
      explanation: "She says, where you die, I will die and be buried (1:17).",
      ref: "Ruth 1:17",
    },
  ],
};

const SUPPORTED: LlmVerdict = {
  verdict: "supported",
  answerSupported: true,
  defensibleDistractors: [],
  explanationConsistent: true,
  notes: "Verse 16 states it directly.",
};

const message = (
  text: string,
  stop_reason: Anthropic.Message["stop_reason"] = "end_turn",
) =>
  ({
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: MODEL,
    content: [{ type: "text", text }],
    stop_reason,
    usage: { input_tokens: 600, output_tokens: 300 },
  }) as unknown as Anthropic.Message;

/** A fake client that answers every request with `reply` and records the requests. */
function fakeClient(
  reply: (p: Anthropic.MessageCreateParamsNonStreaming) => string = () =>
    JSON.stringify(SUPPORTED),
) {
  const calls: Anthropic.MessageCreateParamsNonStreaming[] = [];
  const call: CreateMessage = async (p) => {
    calls.push(p);
    return message(reply(p));
  };
  return { call, calls };
}

const tmp = () => mkdtempSync(join(tmpdir(), "quiz-llm-"));
const withQuestion = (
  quiz: Located<Quiz>,
  i: number,
  patch: Partial<Quiz["questions"][number]>,
): Located<Quiz> => ({
  ...quiz,
  questions: quiz.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)),
});

async function run(
  quizzes: Located<Quiz>[],
  opts: {
    dir: string;
    call?: CreateMessage;
    decisions?: Decisions;
    limit?: number;
  },
) {
  const cache = loadCache(opts.dir);
  const plan = planRun(quizzes, { limit: opts.limit }, cache);
  const reports = await executePlan(plan, {
    cache,
    decisions: opts.decisions ?? {},
    call: opts.call,
    now: () => "2026-12-05",
  });
  await writeReports(reports, opts.dir);
  return { plan, reports, entries: reports.flatMap((r) => r.questions) };
}

describe("prompt", () => {
  const [item] = quizItems([QUIZ]);

  it("contains the BSB text of the cited passage, and only that passage", () => {
    const prompt = buildPrompt(item);
    const [v16] = getPassage("BSB", "Ruth 1:16");
    const [v17] = getPassage("BSB", "Ruth 1:17");
    expect(prompt).toContain(`1:16 ${v16.text}`);
    expect(prompt).not.toContain(v17.text);
    expect(prompt).toContain('ref="Ruth 1:16"');
  });

  it("carries the question, numbered choices, marked answer and explanation", () => {
    const prompt = buildPrompt(item);
    expect(prompt).toContain(item.question.prompt);
    expect(prompt).toContain("[0] Wherever you go, I will go");
    expect(prompt).toContain("[1] I will return to Moab");
    expect(prompt).toContain("Marked answer: [0] Wherever you go, I will go");
    expect(prompt).toContain(item.question.explanation);
    expect(prompt).toMatch(/only from the passage/);
  });

  it("asks for adaptive thinking and structured JSON output from the agreed model", () => {
    const p = messageParams(item);
    expect(p.model).toBe("claude-opus-5-5");
    expect(p.thinking).toEqual({ type: "adaptive" });
    expect(p.output_config?.format?.type).toBe("json_schema");
    expect(p.system).toMatch(/Judge only from the passage/);
  });
});

describe("parseVerdict", () => {
  const q = QUIZ.questions[1]; // 3 choices, answer 1

  it("accepts a well-formed verdict and normalises distractors", () => {
    const r = parseVerdict(
      JSON.stringify({
        ...SUPPORTED,
        verdict: "ambiguous",
        defensibleDistractors: [2, 0, 2],
        suggestedFix: "Say which place.",
      }),
      q,
    );
    expect(r).toEqual({
      ok: true,
      value: {
        ...SUPPORTED,
        verdict: "ambiguous",
        defensibleDistractors: [0, 2],
        suggestedFix: "Say which place.",
      },
    });
  });

  it("rejects text that is not JSON", () => {
    expect(parseVerdict("The answer looks fine.", q)).toEqual({
      ok: false,
      error: "response is not valid JSON",
    });
  });

  it("rejects an unknown verdict or a missing field", () => {
    const bad = parseVerdict(
      JSON.stringify({ ...SUPPORTED, verdict: "pass" }),
      q,
    );
    expect(bad.ok).toBe(false);
    const missing: Partial<LlmVerdict> = { ...SUPPORTED };
    delete missing.answerSupported;
    const r = parseVerdict(JSON.stringify(missing), q);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("answerSupported");
  });

  it("rejects distractor indexes that are out of range or the marked answer", () => {
    for (const d of [[3], [1]]) {
      const r = parseVerdict(
        JSON.stringify({ ...SUPPORTED, defensibleDistractors: d }),
        q,
      );
      expect(r.ok).toBe(false);
    }
  });
});

describe("running the check", () => {
  it("marks every question review: needed, even when all are supported", async () => {
    const { call } = fakeClient();
    const { entries, reports } = await run([QUIZ], { dir: tmp(), call });
    expect(entries).toHaveLength(2);
    for (const e of entries) {
      expect(e.status).toBe("checked");
      expect(e.result?.verdict).toBe("supported");
      expect(e.flagged).toBe(false);
      expect(e.review).toBe("needed");
    }
    expect(reports[0].summary.reviewNeeded).toBe(2);
    expect(renderMarkdown(reports[0])).toContain(
      "## Not flagged, awaiting review (2)",
    );
  });

  it("flags problems and lists flagged questions first in the Markdown", async () => {
    const { call } = fakeClient((p) =>
      JSON.stringify(
        String(p.messages[0].content).includes("buried")
          ? {
              ...SUPPORTED,
              verdict: "ambiguous",
              defensibleDistractors: [2],
              explanationConsistent: false,
              notes: "Verse 17 does not name a place.",
            }
          : SUPPORTED,
      ),
    );
    const { entries, reports } = await run([QUIZ], { dir: tmp(), call });
    const q2 = entries.find((e) => e.question === "q2")!;
    expect(q2.flagged).toBe(true);
    expect(q2.flags).toEqual([
      "verdict is ambiguous",
      'wrong choice [2] "In Jerusalem" is also supported',
      "the explanation does not match the passage",
    ]);
    const md = renderMarkdown(reports[0]);
    expect(md.indexOf("## Flagged")).toBeGreaterThan(-1);
    expect(md.indexOf("## Flagged")).toBeLessThan(md.indexOf("## Not flagged"));
  });

  it("records a malformed response as a failed check, flagged, not cached", async () => {
    const dir = tmp();
    const bad = fakeClient(() => '{"verdict": "supported"');
    const first = await run([QUIZ], { dir, call: bad.call });
    for (const e of first.entries) {
      expect(e.status).toBe("error");
      expect(e.error).toBe("response is not valid JSON");
      expect(e.flagged).toBe(true);
      expect(e.review).toBe("needed");
    }
    const again = fakeClient();
    await run([QUIZ], { dir, call: again.call });
    expect(again.calls).toHaveLength(2); // errors are retried on the next run
  });

  it("treats a refusal or a truncated response as a failed check", async () => {
    for (const stop of ["refusal", "max_tokens"] as const) {
      const call: CreateMessage = async () =>
        message(JSON.stringify(SUPPORTED), stop);
      const { entries } = await run([QUIZ], { dir: tmp(), call });
      expect(entries.every((e) => e.status === "error")).toBe(true);
    }
  });

  it("caches verdicts so a re-run bills only changed questions", async () => {
    const dir = tmp();
    const first = fakeClient();
    await run([QUIZ], { dir, call: first.call });
    expect(first.calls).toHaveLength(2);

    const second = fakeClient();
    const { entries } = await run([QUIZ], { dir, call: second.call });
    expect(second.calls).toHaveLength(0);
    expect(entries.every((e) => e.status === "checked")).toBe(true);

    const edited = withQuestion(QUIZ, 1, {
      choices: ["In Moab", "Where Naomi dies", "In Bethlehem"],
    });
    const third = fakeClient();
    await run([edited], { dir, call: third.call });
    expect(third.calls).toHaveLength(1);
    expect(String(third.calls[0].messages[0].content)).toContain(
      "In Bethlehem",
    );
  });

  it("--limit caps billing; a fully cached run needs no client", async () => {
    const dir = tmp();
    const limited = fakeClient();
    const { entries } = await run([QUIZ], {
      dir,
      call: limited.call,
      limit: 1,
    });
    expect(limited.calls).toHaveLength(1);
    expect(entries.map((e) => e.status)).toEqual(["checked", "not-run"]);
    expect(entries[1].review).toBe("needed");
    await expect(run([QUIZ], { dir })).rejects.toThrow(/no client/);

    await run([QUIZ], { dir, call: fakeClient().call });
    const offline = await run([QUIZ], { dir });
    expect(offline.entries.every((e) => e.status === "checked")).toBe(true);
  });

  it("writes JSON and Markdown reports per book", async () => {
    const dir = tmp();
    await run([QUIZ], { dir, call: fakeClient().call });
    expect(existsSync(join(dir, "ruth.md"))).toBe(true);
    const report = JSON.parse(readFileSync(join(dir, "ruth.json"), "utf8"));
    expect(report.book).toBe("ruth");
    expect(report.questions.map((e: { review: string }) => e.review)).toEqual([
      "needed",
      "needed",
    ]);
  });
});

describe("decisions", () => {
  const decide = (
    q: Quiz["questions"][number],
    decision: "approved" | "rejected",
  ) =>
    withDecision({}, QUIZ.id, q.id, {
      contentHash: contentHash(q),
      decision,
      by: "reviewer",
      date: "2026-12-05",
    });

  it("a decision for the current content sets review", async () => {
    const decisions = decide(QUIZ.questions[0], "approved");
    const { entries } = await run([QUIZ], {
      dir: tmp(),
      call: fakeClient().call,
      decisions,
    });
    expect(entries[0].review).toBe("approved");
    expect(entries[0].decision?.by).toBe("reviewer");
    expect(entries[1].review).toBe("needed");
  });

  it("any change to the question invalidates the old decision", async () => {
    const decisions = decide(QUIZ.questions[0], "approved");
    for (const patch of [
      { explanation: "Ruth promises to go wherever Naomi goes (Ruth 1:16)." },
      { answer: 1 },
      { ref: "Ruth 1:16-17" },
      { prompt: "What did Ruth promise Naomi?" },
    ]) {
      const { entries } = await run([withQuestion(QUIZ, 0, patch)], {
        dir: tmp(),
        call: fakeClient().call,
        decisions,
      });
      expect(entries[0].review).toBe("needed");
      expect(entries[0].staleDecision?.decision).toBe("approved");
    }
  });

  it("the content hash ignores the question id and quiz metadata", () => {
    const q = QUIZ.questions[0];
    expect(contentHash({ ...q, id: "renamed" })).toBe(contentHash(q));
    expect(contentHash({ ...q, choices: [...q.choices].reverse() })).not.toBe(
      contentHash(q),
    );
  });

  it("withDecision keeps keys sorted and replaces an earlier decision", () => {
    const d = {
      contentHash: "abcdef0123456789",
      decision: "rejected" as const,
      by: "r",
      date: "2026-12-05",
    };
    let all = withDecision({}, "b-quiz", "q2", d);
    all = withDecision(all, "a-quiz", "q1", d);
    all = withDecision(all, "b-quiz", "q1", { ...d, decision: "approved" });
    expect(Object.keys(all)).toEqual(["a-quiz", "b-quiz"]);
    expect(Object.keys(all["b-quiz"])).toEqual(["q1", "q2"]);
    expect(all["b-quiz"].q1.decision).toBe("approved");
  });
});

describe("dry run and credentials", () => {
  it("estimates tokens and cost without calling anything", () => {
    const plan = planRun([QUIZ], {}, new Map());
    const est = estimate(plan);
    expect(plan.toCall).toHaveLength(2);
    expect(est.inputTokens).toBeGreaterThan(100);
    expect(est.outputTokens).toBe(3000);
    expect(est.cost).toBeCloseTo((est.inputTokens * 4 + 3000 * 20) / 1e6);
  });

  it("fails with sign-in guidance when no credential is set", () => {
    const missing = join(tmp(), ".env"); // does not exist
    expect(() => ensureCredentials({}, missing)).toThrow(MISSING_CREDENTIAL);
    expect(MISSING_CREDENTIAL).toContain("ant auth login");
    expect(MISSING_CREDENTIAL).toContain(".env");
    expect(() =>
      ensureCredentials({ ANTHROPIC_PROFILE: "default" }, missing),
    ).not.toThrow();
  });
});
