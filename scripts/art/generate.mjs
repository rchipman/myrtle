#!/usr/bin/env node
// Generate Myrtle portrait candidates with the Gemini API (build-time only).
// Usage: node --env-file=.env scripts/art/generate.mjs <figure-or-scene> [count] [model]
//   figure: a key in scripts/art/prompts.json (e.g. peter), count: candidates (default 2)
//   model:  default gemini-3.1-flash-image-preview. Pro image models are refused (Rob, 2026-12-09:
//           Flash is much cheaper and good enough; no prompt goes out to Pro).
//   Prefer scripts/art/batch.mjs: the same prompts, many at once.
//   Refused when it would pass Myrtle's Gemini budget (scripts/gemini/budget.mjs); adds its
//   line to data/art/picture-ledger.jsonl.
// Outputs: <data root>/art/candidates/<figure>-<n>.png (scripts/art/art-root.mjs) — review,
// then move keepers to <data root>/art/reference/ and run scripts/art/manifest.mjs.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { openRun, settle, takeOk } from "../gemini/budget.mjs";
import { pictureEstimate } from "../gemini/prices.mjs";
import { artPath, candidatesDir } from "./art-root.mjs";
import {
  appendPictures,
  pictureLine,
  responseCost,
} from "./picture-ledger.mjs";

if (!process.env.GEMINI_API_KEY) {
  console.error("Set GEMINI_API_KEY (from Google AI Studio). Never commit it.");
  process.exit(1);
}
const [robOk, argv] = takeOk(process.argv.slice(2));
const [figure, countArg, modelArg] = argv;
const cfg = JSON.parse(await readFile("scripts/art/prompts.json", "utf8"));
const isScene = Boolean(cfg.scenes?.[figure]);
const fig = cfg.figures[figure] || cfg.scenes?.[figure];
if (!fig) {
  console.error(
    `Unknown key. Figures: ${Object.keys(cfg.figures).join(", ")}\nScenes: ${Object.keys(cfg.scenes || {}).join(", ")}`,
  );
  process.exit(1);
}
const count = Number(countArg || 2);
const model = modelArg || "gemini-3.1-flash-image-preview";
if (/pro/i.test(model)) {
  console.error(
    `Refusing ${model}: Myrtle uses Flash only (no Pro image model).`,
  );
  process.exit(1);
}
const suffix =
  (fig.style && cfg[fig.style]) ||
  (isScene ? cfg.sceneStyleSuffix : cfg.styleSuffix);
const prompt = `${fig.subject}\n${suffix.replace("{ACCENT}", fig.accent)}`;
const refPaths = fig.refs || cfg.references;
const aspect = fig.aspect || "1:1";
const mime = (p) => (p.endsWith(".png") ? "image/png" : "image/jpeg");

const refs = await Promise.all(
  refPaths.map(async (p) => ({
    inline_data: {
      mime_type: mime(p),
      data: (await readFile(artPath(p))).toString("base64"),
    },
  })),
);

const outDir = candidatesDir();
await mkdir(outDir, { recursive: true });
const service = "standard";
const each = pictureEstimate({ model, service, prompt, refs: refs.length });
const run = openRun({
  kind: "picture",
  what: `${figure} x${count}`,
  model,
  service,
  usd: each * count,
  ok: robOk,
});
const batches = [];
const results = [];
try {
  for (let i = 1; i <= count; i++) {
    const { ref, json } = await run.post({
      usd: each,
      body: {
        contents: [{ parts: [{ text: prompt }, ...refs] }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { aspectRatio: aspect },
        },
      },
    });
    const part = json.candidates?.[0]?.content?.parts?.find(
      (p) => p.inlineData || p.inline_data,
    );
    const name = `${figure}-${Date.now()}-${i}`;
    const got = { key: name, saved: Boolean(part), usage: json.usageMetadata };
    batches.push(ref);
    results.push(got);
    settle(ref, responseCost({ model, service, ...got }));
    if (!part) {
      console.error("No image returned:", JSON.stringify(json).slice(0, 500));
      continue;
    }
    const data = (part.inlineData || part.inline_data).data;
    const out = path.join(outDir, `${name}.png`);
    await writeFile(out, Buffer.from(data, "base64"));
    console.log(`saved ${out}`);
  }
} finally {
  // what was paid for is written down even when a later request fails
  run.close();
  if (results.length)
    appendPictures(
      pictureLine({ model, service, batches, results, source: "generate.mjs" }),
    );
}
