#!/usr/bin/env node
// Generate Myrtle art candidates through the Gemini Batch API (half the
// standard price; results usually land within minutes, at most 24 hours).
// Usage:
//   node --env-file=.env scripts/art/batch.mjs submit <key,key,...> [count] [model]
//   node --env-file=.env scripts/art/batch.mjs fetch <batches/ID>
// Keys are figures or scenes in scripts/art/prompts.json. count: candidates
// per key (default 2). model: default gemini-3.1-flash-image-preview.
// `fetch` waits until the batch is done, then writes docs/art/candidates/<key>-batch-<n>.png.
// Reference images are shrunk to 1024px JPEG first, to keep the inline batch small.
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, writeFile, mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const API = "https://generativelanguage.googleapis.com/v1beta";
const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("Set GEMINI_API_KEY (from Google AI Studio). Never commit it.");
  process.exit(1);
}
const headers = { "Content-Type": "application/json", "x-goog-api-key": key };
const [cmd, arg, countArg, modelArg] = process.argv.slice(2);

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

async function submit() {
  const cfg = JSON.parse(await readFile("scripts/art/prompts.json", "utf8"));
  const count = Number(countArg || 2);
  const model = modelArg || "gemini-3.1-flash-image-preview";
  if (/pro/i.test(model))
    throw new Error(
      `Refusing ${model}: Myrtle uses Flash only (no Pro image model).`,
    );
  const tmp = await mkdtemp(path.join(os.tmpdir(), "myrtle-refs-"));
  const requests = [];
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
        inline_data: { mime_type: "image/jpeg", data: await shrink(p, tmp) },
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
  const res = await fetch(`${API}/models/${model}:batchGenerateContent`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      batch: {
        display_name: `myrtle-${Date.now()}`,
        input_config: { requests: { requests } },
      },
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  const job = await res.json();
  console.log(`submitted ${requests.length} requests to ${model}: ${job.name}`);
}

async function fetchResults() {
  if (!arg?.startsWith("batches/"))
    throw new Error("Give the batch name, batches/ID.");
  for (;;) {
    const res = await fetch(`${API}/${arg}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
    const job = await res.json();
    const state = job.metadata?.state || job.state;
    if (/SUCCEEDED/.test(state)) {
      const out = job.response || job.metadata?.output || job.output;
      const list =
        out?.inlinedResponses?.inlinedResponses || out?.inlinedResponses || [];
      await mkdir("docs/art/candidates", { recursive: true });
      for (const r of list) {
        const name = r.metadata?.key || `item-${list.indexOf(r)}`;
        const part = r.response?.candidates?.[0]?.content?.parts?.find(
          (p) => p.inlineData || p.inline_data,
        );
        if (!part) {
          console.error(
            `${name}: no image`,
            JSON.stringify(r.error || r).slice(0, 300),
          );
          continue;
        }
        const file = path.join("docs/art/candidates", `${name}.png`);
        await writeFile(
          file,
          Buffer.from((part.inlineData || part.inline_data).data, "base64"),
        );
        console.log(`saved ${file}`);
      }
      const u = job.metadata?.batchStats || {};
      if (Object.keys(u).length) console.log("stats", JSON.stringify(u));
      return;
    }
    if (/FAILED|CANCELLED|EXPIRED/.test(state))
      throw new Error(`batch ${state}`);
    console.log(`${new Date().toISOString()} ${state}`);
    await new Promise((r) => setTimeout(r, 30000));
  }
}

if (cmd === "submit") await submit();
else if (cmd === "fetch") await fetchResults();
else
  console.error(
    "Usage: batch.mjs submit <keys> [count] [model] | fetch <batches/ID>",
  );
