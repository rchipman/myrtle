#!/usr/bin/env node
// Generate Myrtle art candidates through the Gemini Batch API (results usually
// land within minutes, at most 24 hours). Google lists no Batch price for the
// default model, so a picture is counted at the standard one, about $0.07
// (scripts/gemini/prices.mjs).
// Usage:
//   node --env-file=.env scripts/art/batch.mjs submit <key,key,...> [count] [model]
//   node --env-file=.env scripts/art/batch.mjs fetch <batches/ID> [--for <item>]
// submit is refused when it would pass Myrtle's Gemini budget
// (scripts/gemini/budget.mjs); fetch adds the run to data/art/picture-ledger.jsonl,
// under the status item --for names.
// Keys are figures or scenes in scripts/art/prompts.json. count: candidates
// per key (default 2). model: default gemini-3.1-flash-image-preview.
// `fetch` waits until the batch is done, then writes <data root>/art/candidates/<key>-batch-<n>.png
// (scripts/art/art-root.mjs; never git). Reference paths resolve there first.
// Reference images are shrunk to 1024px JPEG first, to keep the inline batch small.
import { execFileSync } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdtemp, readFile, mkdir, rm } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import os from "node:os";
import path from "node:path";
import { openRun, settle, takeOk } from "../gemini/budget.mjs";
import { batchEnds, pictureEstimate } from "../gemini/prices.mjs";
import { readLedger } from "../audio/voicing-ledger.mjs";
import { artPath, candidatesDir } from "./art-root.mjs";
import { PICTURES, appendPictures, pictureLine } from "./picture-ledger.mjs";

const API = "https://generativelanguage.googleapis.com/v1beta";
const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("Set GEMINI_API_KEY (from Google AI Studio). Never commit it.");
  process.exit(1);
}
const headers = { "x-goog-api-key": key };
const [robOk, argv] = takeOk(process.argv.slice(2));
const forAt = argv.indexOf("--for");
const item = forAt < 0 ? null : argv[forAt + 1];
if (forAt >= 0 && !item) throw new Error("--for needs a status item");
const [cmd, arg, countArg, modelArg] = argv.filter(
  (_, i) => forAt < 0 || (i !== forAt && i !== forAt + 1),
);

/**
 * Writes each response's image as <dir>/<key>.png from a finished job, and
 * what each cost to argv[3]: the job's model, its end and its results.
 */
const EXTRACT = `
import base64, json, os, sys
job = json.load(open(sys.argv[1]))
state = (job.get("metadata") or {}).get("state") or job.get("state") or ""
if "SUCCEEDED" not in state:
    import datetime
    print(datetime.datetime.now().isoformat(timespec="seconds"), state)
    sys.exit(0)
out = job.get("response") or job.get("metadata", {}).get("output") or job.get("output") or {}
lst = out.get("inlinedResponses") or []
if isinstance(lst, dict): lst = lst.get("inlinedResponses") or []
results = []
for i, r in enumerate(lst):
    name = (r.get("metadata") or {}).get("key") or f"item-{i}"
    parts = (((r.get("response") or {}).get("candidates") or [{}])[0].get("content") or {}).get("parts") or []
    part = next((p.get("inlineData") or p.get("inline_data") for p in parts if p.get("inlineData") or p.get("inline_data")), None)
    results.append({"key": name, "saved": bool(part), "usage": (r.get("response") or {}).get("usageMetadata")})
    if not part:
        print(f"{name}: no image", json.dumps(r.get("error") or r)[:300], file=sys.stderr)
        continue
    # candidates are shared by every checkout, and some are prompt references:
    # never overwrite; "xb" claims the name even against a fetch running beside this one
    f, n = os.path.join(sys.argv[2], name + ".png"), 2
    while True:
        try:
            with open(f, "xb") as fh: fh.write(base64.b64decode(part["data"]))
            break
        except FileExistsError:
            f = os.path.join(sys.argv[2], f"{name}-{n}.png"); n += 1
    print("saved", f)
meta = job.get("metadata") or {}
with open(sys.argv[3], "w") as fh:
    json.dump({"model": meta.get("model"), "endTime": meta.get("endTime"), "results": results}, fh)
stats = job.get("metadata", {}).get("batchStats")
if stats: print("stats", json.dumps(stats))\nprint(state)
`;

async function shrink(p, dir) {
  const out = path.join(dir, `${path.basename(p).replace(/\.\w+$/, "")}.jpg`);
  execFileSync(
    "sips",
    ["-s", "format", "jpeg", "-Z", "1024", p, "--out", out],
    {
      stdio: "ignore",
    },
  );
  return (await readFile(out)).toString("base64");
}

const DEFAULT_MODEL = "gemini-3.1-flash-image-preview";

async function submit() {
  const cfg = JSON.parse(await readFile("scripts/art/prompts.json", "utf8"));
  const count = Number(countArg || 2);
  const model = modelArg || DEFAULT_MODEL;
  if (/pro/i.test(model))
    throw new Error(
      `Refusing ${model}: Myrtle uses Flash only (no Pro image model).`,
    );
  const tmp = await mkdtemp(path.join(os.tmpdir(), "myrtle-refs-"));
  const requests = [];
  let usd = 0;
  for (const k of (arg || "").split(",").filter(Boolean)) {
    const isScene = Boolean(cfg.scenes?.[k]);
    const fig = cfg.figures[k] || cfg.scenes?.[k];
    if (!fig) throw new Error(`Unknown key: ${k}`);
    const suffix =
      (fig.style && cfg[fig.style]) ||
      (isScene ? cfg.sceneStyleSuffix : cfg.styleSuffix);
    const prompt = `${fig.subject}\n${suffix.replace("{ACCENT}", fig.accent)}`;
    const refs = [];
    for (const p of fig.refs || cfg.references)
      refs.push({
        inline_data: {
          mime_type: "image/jpeg",
          data: await shrink(artPath(p), tmp),
        },
      });
    usd +=
      count *
      pictureEstimate({
        model,
        service: "batch",
        prompt,
        refs: refs.length,
        when: batchEnds(),
      });
    for (let i = 1; i <= count; i++)
      requests.push({
        request: {
          contents: [{ parts: [{ text: prompt }, ...refs] }],
          generationConfig: {
            responseModalities: ["TEXT", "IMAGE"],
            imageConfig: { aspectRatio: fig.aspect || "1:1" },
          },
        },
        metadata: { key: `${k}-batch-${i}` },
      });
  }
  if (!requests.length) throw new Error("No keys given.");
  const run = openRun({
    kind: "picture",
    what: `${arg} x${count}`,
    model,
    service: "batch",
    usd,
    ok: robOk,
  });
  const { json: job } = await run.post({
    usd,
    body: {
      batch: {
        display_name: `myrtle-${Date.now()}`,
        input_config: { requests: { requests } },
      },
    },
  });
  run.close();
  console.log(`submitted ${requests.length} requests to ${model}: ${job.name}`);
}

/** The run's line in the picture ledger, once: a second fetch costs nothing. */
async function record(file) {
  if (readLedger(PICTURES).some((l) => l.batches.includes(arg)))
    return console.log(`${arg} is in the ledger already: not charged again`);
  const { model, endTime, results } = JSON.parse(await readFile(file, "utf8"));
  const line = appendPictures(
    pictureLine({
      item,
      model: model?.replace(/^models\//, "") ?? DEFAULT_MODEL,
      service: "batch",
      batches: [arg],
      results,
      pricedAt: endTime ?? undefined,
      source: "batch.mjs",
    }),
  );
  settle(arg, line.usd);
  console.log(
    `ledger: ${line.saved.length} of ${line.asked} pictures, $${line.usd.toFixed(2)}`,
  );
}

async function fetchResults() {
  if (!arg?.startsWith("batches/"))
    throw new Error("Give the batch name, batches/ID.");
  const outDir = candidatesDir();
  await mkdir(outDir, { recursive: true });
  const dir = await mkdtemp(path.join(os.tmpdir(), "myrtle-batch-"));
  const raw = path.join(dir, "job.json");
  const used = path.join(dir, "used.json");
  try {
    for (;;) {
      // a finished batch is larger than a Node string can hold: stream it
      // to disk and let Python read the state and pull the images out
      const res = await fetch(`${API}/${arg}`, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      await pipeline(Readable.fromWeb(res.body), createWriteStream(raw));
      const state = execFileSync(
        "python3",
        ["-I", "-c", EXTRACT, raw, outDir, used],
        { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
      );
      process.stdout.write(state);
      if (/SUCCEEDED/.test(state)) return await record(used);
      if (/FAILED|CANCELLED|EXPIRED/.test(state)) {
        if (/FAILED/.test(state)) settle(arg, 0);
        throw new Error(`batch ${state.trim()}`);
      }
      await new Promise((r) => setTimeout(r, 30000));
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

if (cmd === "submit") await submit();
else if (cmd === "fetch") await fetchResults();
else
  console.error(
    "Usage: batch.mjs submit <keys> [count] [model] | fetch <batches/ID>",
  );
