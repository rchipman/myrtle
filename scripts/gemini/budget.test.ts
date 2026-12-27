import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BUDGET, takeOk, tally } from "./budget.mjs";
import { SOURCE, READ, pictureCost, priceOf } from "./prices.mjs";

const TTS = "gemini-3.8-flash-tts";
const IMAGE = "gemini-3.1-flash-image-preview";
const DAY = "2026-12-28T00:00:00Z";

describe("Gemini prices", () => {
  it("change on their day, and say where they were read", () => {
    expect(priceOf(TTS, "batch", "2026-12-31T23:59:59Z").audio).toBe(4.5);
    expect(priceOf(TTS, "batch", "2027-01-01T00:00:00Z").audio).toBe(9);
    expect(SOURCE).toMatch(/^https:.*pricing/);
    expect(READ).toMatch(/^\d{4}-\d\d-\d\d$/);
  });

  it("refuse a model with none, a Pro one too", () => {
    expect(() => priceOf("gemini-3-pro-image", "batch")).toThrow(/No batch/);
  });

  it("count a picture by its tokens", () => {
    const usage = {
      promptTokenCount: 1000,
      candidatesTokenCount: 1220,
      thoughtsTokenCount: 100,
      candidatesTokensDetails: [
        { modality: "TEXT", tokenCount: 100 },
        { modality: "IMAGE", tokenCount: 1120 },
      ],
    };
    expect(
      pictureCost({ model: IMAGE, service: "batch", usage, when: DAY }),
    ).toBeCloseTo((1000 * 0.5 + 200 * 3 + 1120 * 60) / 1e6, 8);
    // with no split it is all counted as picture
    const bare = { candidatesTokenCount: 1120, candidatesTokensDetails: [] };
    expect(
      pictureCost({ model: IMAGE, service: "batch", usage: bare, when: DAY }),
    ).toBeCloseTo(0.0672, 8);
  });
});

describe("what the budget has paid for", () => {
  const send = (id: string, usd: number, over = {}) => ({
    id,
    date: DAY,
    kind: "voice",
    usd,
    ...over,
  });

  it("counts a run at its estimate until it is fetched, then at its cost", () => {
    const spend: object[] = [
      send("1", 5),
      { ref: "1", batch: "batches/a" },
      send("2", 3),
      { ref: "2", paid: 0 },
    ];
    expect(tally({ spend })).toMatchObject({ spent: 0, waiting: 5, left: 45 });
    spend.push({ ref: "batches/a", paid: 4 }, { ref: "batches/a", paid: 9 });
    expect(tally({ spend })).toMatchObject({ spent: 4, waiting: 0, left: 46 });
  });

  it("counts a run once, in this Mac's record or a ledger or both", () => {
    const spend = [send("1", 5), { ref: "1", batch: "batches/a" }];
    const ledgers = [
      { date: DAY, batches: ["batches/a"], usd: 4 },
      { date: DAY, batches: ["batches/a"], usd: 0 },
      { date: DAY, batches: ["batches/b"], usd: 2, kind: "picture" },
      { date: "2026-12-26T23:00:00Z", batches: ["batches/old"], usd: 40 },
    ];
    const sent = [
      { date: DAY, batch: "batches/a", lines: {}, usd: 5 },
      { date: DAY, batch: "batches/c", lines: {}, usd: 1 },
      { date: DAY, batch: "batches/d", lines: {}, usd: 1 },
      { date: DAY, batch: "batches/d", failed: "JOB_STATE_FAILED" },
      { date: DAY, batch: "batches/e", lines: {}, usd: 0.5 },
      { date: DAY, batch: "batches/e", failed: "JOB_STATE_EXPIRED" },
    ];
    expect(tally({ spend, sent, ledgers })).toEqual({
      spent: 6,
      waiting: 1.5,
      left: 42.5,
      voice: 5.5,
      pictures: 2,
    });
  });

  it("takes Rob's OK only in words", () => {
    expect(takeOk(["submit", "x", "--rob-ok", "yes, Jan 3"])).toEqual([
      "yes, Jan 3",
      ["submit", "x"],
    ]);
    expect(() => takeOk(["submit", "x", "--rob-ok"])).toThrow(/words/);
    expect(() => takeOk(["submit", "--rob-ok", "--only", "a"])).toThrow();
  });
});

// The real scripts, run against a fetch that never leaves this machine.
describe("the scripts that pay Gemini", () => {
  let dir: string;
  let data: string;
  const repo = process.cwd();
  const calls = () =>
    existsSync(path.join(dir, "calls"))
      ? readFileSync(path.join(dir, "calls"), "utf8").trim().split("\n")
      : [];
  const jsonl = (file: string) =>
    readFileSync(file, "utf8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));

  beforeEach(() => {
    dir = mkdtempSync(path.join(os.tmpdir(), "budget-"));
    data = path.join(dir, "data-root");
    for (const d of ["scripts/art", "data/audio/names-audit", "data-root"])
      mkdirSync(path.join(dir, d), { recursive: true });
    writeFileSync(path.join(dir, "data/audio/voicing-ledger.jsonl"), "");
    copyFileSync(
      path.join(repo, "scripts/art/prompts.json"),
      path.join(dir, "scripts/art/prompts.json"),
    );
    writeFileSync(
      path.join(dir, "spec.json"),
      JSON.stringify([
        { id: "a", name: "Eli", say: "EE-lye", line: "Eli sat down." },
      ]),
    );
    const usage = `{ promptTokenCount: 200, candidatesTokenCount: Number(process.env.FAKE_TOKENS ?? 1120) }`;
    const answer = `{ candidates: [{ content: { parts: [{ inlineData: { data: "aGk=" } }] } }], usageMetadata: ${usage} }`;
    writeFileSync(
      path.join(dir, "fake-fetch.mjs"),
      `import { appendFileSync } from "node:fs";
       globalThis.fetch = async (url, o = {}) => {
         appendFileSync(${JSON.stringify(path.join(dir, "calls"))}, (o.method ?? "GET") + " " + url + "\\n");
         if (process.env.FAKE_STATUS) return new Response("no", { status: Number(process.env.FAKE_STATUS) });
         const answer = ${answer};
         return Response.json(
           !o.method ? { metadata: { state: "BATCH_STATE_SUCCEEDED", model: "models/${IMAGE}", endTime: "${DAY}" }, response: { inlinedResponses: { inlinedResponses: [{ metadata: { key: "seal-1" }, response: answer }, { metadata: { key: "seal-2" }, error: { code: 13 } }] } } }
           : String(url).includes(":batch") ? { name: "batches/1" } : answer);
       };`,
    );
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const spentAlready = (usd: number) =>
    writeFileSync(
      path.join(data, "gemini-spend.jsonl"),
      JSON.stringify({ id: "0", date: DAY, kind: "voice", usd }) + "\n",
    );
  const script = (file: string, args: string[], env = {}) => {
    const r = spawnSync(
      process.execPath,
      [
        "--import",
        path.join(dir, "fake-fetch.mjs"),
        path.join(repo, file),
        ...args,
      ],
      {
        cwd: dir,
        encoding: "utf8",
        env: {
          ...process.env,
          MYRTLE_DATA: data,
          GEMINI_API_KEY: "test",
          ...env,
        },
      },
    );
    return { status: r.status, text: r.stdout + r.stderr };
  };

  const RUNS: [string, string[]][] = [
    ["scripts/art/batch.mjs", ["submit", "wax-seal-gold", "2"]],
    ["scripts/art/generate.mjs", ["wax-seal-gold", "1"]],
    ["scripts/audio/names-tryout.mjs", ["submit", "spec.json"]],
  ];

  it.each(RUNS)("%s is refused over the limit, before any request", (f, a) => {
    spentAlready(BUDGET.usd - 0.00001);
    const r = script(f, a);
    expect(r.text).toMatch(/spent \$0\.00, sent and not fetched about \$50/);
    expect(r.text).toContain("Refused, nothing sent");
    expect(r.status).not.toBe(0);
    expect(calls()).toEqual([]);
    expect(existsSync(path.join(data, "gemini-run.lock"))).toBe(false);
  });

  it.each(RUNS)("%s passes under it, and on Rob's OK over it", (f, a) => {
    spentAlready(10);
    expect(script(f, a).status).toBe(0);
    expect(calls()).toHaveLength(1);
    expect(jsonl(path.join(data, "gemini-spend.jsonl"))[1]).toMatchObject({
      usd: expect.any(Number),
      model: expect.any(String),
    });
    spentAlready(60);
    expect(script(f, [...a, "--rob-ok", "go, Jan 3"]).status).toBe(0);
    expect(calls()).toHaveLength(2);
    expect(jsonl(path.join(data, "gemini-spend.jsonl"))[1].ok).toBe(
      "go, Jan 3",
    );
  });

  it("a picture batch writes its line when fetched, once", () => {
    const f = "scripts/art/batch.mjs";
    script(f, ["submit", "wax-seal-gold", "2"]);
    const spend = () => ({
      spend: jsonl(path.join(data, "gemini-spend.jsonl")),
    });
    expect(tally(spend()).waiting).toBeGreaterThan(0.13);
    const get = ["fetch", "batches/1", "--for", "seals"];
    expect(script(f, get)).toMatchObject({ status: 0 });
    expect(script(f, get).text).toContain("not charged again");
    const lines = jsonl(path.join(dir, "data/art/picture-ledger.jsonl"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      item: "seals",
      asked: 2,
      saved: ["seal-1"],
      noImage: ["seal-2"],
      batches: ["batches/1"],
      usd: 0.0673,
    });
    expect(tally({ ...spend(), ledgers: lines })).toMatchObject({
      spent: 0.0673,
      waiting: 0,
      pictures: 0.0673,
    });
  });

  it("a picture made at once writes its line too", () => {
    script("scripts/art/generate.mjs", ["wax-seal-gold", "2"]);
    const lines = jsonl(path.join(dir, "data/art/picture-ledger.jsonl"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ asked: 2, service: "standard" });
    const spend = jsonl(path.join(data, "gemini-spend.jsonl"));
    const t = tally({ spend, ledgers: lines });
    expect(t.spent).toBeCloseTo(0.1346, 6);
    expect(t.waiting).toBe(0);
  });

  it("a request Google refuses costs nothing", () => {
    const r = script(...RUNS[0], { FAKE_STATUS: "429" });
    expect(r.status).not.toBe(0);
    const spend = jsonl(path.join(data, "gemini-spend.jsonl"));
    expect(tally({ spend }).left).toBe(BUDGET.usd);
  });

  it("one a gateway timed out on stays counted", () => {
    script(...RUNS[0], { FAKE_STATUS: "504" });
    const spend = jsonl(path.join(data, "gemini-spend.jsonl"));
    expect(tally({ spend }).waiting).toBeGreaterThan(0.13);
  });

  it("stops part way when a picture cost more than was thought", () => {
    spentAlready(BUDGET.usd - 0.15);
    const r = script("scripts/art/generate.mjs", ["wax-seal-gold", "2"], {
      FAKE_TOKENS: "2000",
    });
    expect(r.text).toContain("Stopped: $0.03 is left");
    expect(calls()).toHaveLength(1);
    const lines = jsonl(path.join(dir, "data/art/picture-ledger.jsonl"));
    expect(lines[0]).toMatchObject({ asked: 1, usd: 0.1201 });
  });

  it("sends nothing while another run is sending", () => {
    writeFileSync(path.join(data, "gemini-run.lock"), "1");
    expect(script(...RUNS[0]).text).toContain("another paid Gemini run");
    expect(calls()).toEqual([]);
    expect(existsSync(path.join(data, "gemini-run.lock"))).toBe(true);
  });

  it("are the only ones: nothing else asks Gemini to generate", () => {
    const files = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) =>
        e.name === "node_modules"
          ? []
          : e.isDirectory()
            ? files(`${d}/${e.name}`)
            : /\.(m?[jt]sx?|cjs|py|sh)$/.test(e.name) &&
                !/\.test\.tsx?$/.test(e.name)
              ? [`${d}/${e.name}`]
              : [],
      );
    const asks =
      /generateContent|streamGenerate|:predict|@google\/gen|google\.genai/i;
    const paying = [...files("scripts"), ...files("src")].filter((f) =>
      asks.test(readFileSync(f, "utf8")),
    );
    expect(paying).toEqual(["scripts/gemini/budget.mjs"]);
  });
});
