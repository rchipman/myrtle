#!/usr/bin/env node
// Generate Myrtle portrait candidates with the Gemini API (build-time only).
// Usage: node --env-file=.env scripts/art/generate.mjs <figure-or-scene> [count] [model]
//   figure: a key in scripts/art/prompts.json (e.g. peter), count: candidates (default 2)
//   model:  default gemini-3-pro-image-preview (Nano Banana Pro); cheaper drafts: gemini-3.1-flash-image-preview
// Outputs: docs/art/candidates/<figure>-<n>.png  — review, then copy keepers to docs/art/reference/.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("Set GEMINI_API_KEY (from Google AI Studio). Never commit it.");
  process.exit(1);
}
const [figure, countArg, modelArg] = process.argv.slice(2);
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
const model = modelArg || "gemini-3-pro-image-preview";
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
      data: (await readFile(p)).toString("base64"),
    },
  })),
);

await mkdir("docs/art/candidates", { recursive: true });
for (let i = 1; i <= count; i++) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, ...refs] }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: { aspectRatio: aspect },
        },
      }),
    },
  );
  if (!res.ok) {
    console.error(`HTTP ${res.status}: ${await res.text()}`);
    process.exit(1);
  }
  const json = await res.json();
  const part = json.candidates?.[0]?.content?.parts?.find(
    (p) => p.inlineData || p.inline_data,
  );
  if (!part) {
    console.error("No image returned:", JSON.stringify(json).slice(0, 500));
    continue;
  }
  const data = (part.inlineData || part.inline_data).data;
  const out = path.join(
    "docs/art/candidates",
    `${figure}-${Date.now()}-${i}.png`,
  );
  await writeFile(out, Buffer.from(data, "base64"));
  console.log(`saved ${out}`);
}
