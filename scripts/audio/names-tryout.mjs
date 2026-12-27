#!/usr/bin/env node
// Does the narrator follow a respelling? (narration-names-audit step 3.) For a
// few flagged names, short lines are voiced on Flash Batch with the name
// respelled in the text (Mel-KIZ-eh-dek), then read back by
// names-audit.py --tryout, which cuts each name out and hears it as sounds.
//
//   node --env-file=.env scripts/audio/names-tryout.mjs submit <spec.json>
//   node --env-file=.env scripts/audio/names-tryout.mjs fetch <batches/ID> --for <item>
//
// spec.json: [{ id, name, say, line }]: `line` holds the written name; `say`
// is the respelling that replaces it in what is sent. Clips land in
// public/audio/names-tryout/<id>.mp3 (tail-cut as every clip) and the spec
// with each clip's text in data/audio/names-audit/tryout.json.
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { voicedClip } from "./narration-clip.mjs";
import { appendRun, readLedger, runLine } from "./voicing-ledger.mjs";
import { openRun, settle, takeOk } from "../gemini/budget.mjs";
import {
  AUDIO_TOKENS_PER_SEC,
  batchEnds,
  usdPerSec,
} from "../gemini/prices.mjs";

const API = "https://generativelanguage.googleapis.com/v1beta";
const MODEL = "gemini-3.8-flash-tts";
const VOICE = "Sulafat";
const LEAD = "Say warmly: ";
const OUT = "data/audio/names-audit/tryout.json";
const [robOk, argv] = takeOk(process.argv.slice(2));
const [cmd, arg, ...rest] = argv;
const headers = {
  "Content-Type": "application/json",
  "x-goog-api-key": process.env.GEMINI_API_KEY,
};

const sent = (c) => c.line.replace(c.name, c.say);

if (cmd === "submit") {
  const spec = JSON.parse(readFileSync(arg, "utf8"));
  const requests = spec.map((c) => ({
    request: {
      contents: [{ parts: [{ text: `${LEAD}${sent(c)}` }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } },
        },
      },
    },
    metadata: { key: c.id },
  }));
  // 2.2 words a second and the spoken lead, as narrate.mjs counts
  const words = spec.reduce((a, c) => a + sent(c).split(" ").length + 2, 0);
  const usd = (words / 2.2) * usdPerSec(batchEnds(), MODEL);
  const run = openRun({
    kind: "voice",
    what: "names tryout",
    model: MODEL,
    service: "batch",
    usd,
    ok: robOk,
  });
  const { json: job } = await run.post({
    usd,
    body: {
      batch: {
        display_name: "myrtle-names-tryout",
        input_config: { requests: { requests } },
      },
    },
  });
  run.close();
  writeFileSync(OUT, JSON.stringify(spec, null, 1) + "\n");
  console.log(
    `${job.name}, ${spec.length} clips; then: fetch ${job.name} --for <item>`,
  );
} else if (cmd === "fetch") {
  const item = rest[rest.indexOf("--for") + 1];
  const spec = JSON.parse(readFileSync(OUT, "utf8"));
  let job;
  for (;;) {
    const res = await fetch(`${API}/${arg}`, { headers });
    job = await res.json();
    if (!res.ok)
      throw new Error(`${arg}: ${JSON.stringify(job).slice(0, 400)}`);
    const state = job.metadata?.state ?? job.state ?? "";
    if (/SUCCEEDED/.test(state)) break;
    if (/FAILED|CANCELLED|EXPIRED/.test(state)) {
      if (/FAILED/.test(state)) settle(arg, 0);
      throw new Error(`${arg}: ${state}`);
    }
    console.log(new Date().toISOString().slice(11, 19), state);
    await new Promise((r) => setTimeout(r, 30_000));
  }
  let list =
    (job.response ?? job.metadata?.output ?? {}).inlinedResponses ?? [];
  if (!Array.isArray(list)) list = list.inlinedResponses ?? [];
  const tmp = mkdtempSync(path.join(os.tmpdir(), "tryout-"));
  mkdirSync("public/audio/names-tryout", { recursive: true });
  const clips = [];
  const saved = new Set();
  for (const r of list) {
    const k = r.metadata?.key;
    const part = r.response?.candidates?.[0]?.content?.parts?.find(
      (p) => p.inlineData ?? p.inline_data,
    );
    const data = part && (part.inlineData ?? part.inline_data);
    if (!k || !data) continue;
    const rate = Number(/rate=(\d+)/.exec(data.mimeType ?? "")?.[1] ?? 24000);
    const file = `public/audio/names-tryout/${k}.mp3`;
    voicedClip(Buffer.from(data.data, "base64"), rate, file);
    const sec = (data.data.length * 0.75) / 2 / rate;
    clips.push({ key: k, sec, keptSec: sec, hash: k });
    saved.add(k);
  }
  rmSync(tmp, { recursive: true, force: true });
  for (const c of spec) c.sent = sent(c);
  const missing = spec.filter((c) => !saved.has(c.id)).map((c) => c.id);
  if (missing.length) console.error(`no audio for ${missing.join(" ")}`);
  writeFileSync(
    OUT,
    JSON.stringify(
      spec.filter((c) => saved.has(c.id)),
      null,
      1,
    ) + "\n",
  );
  // a batch already in the ledger was paid for once (narrate.mjs does the same)
  if (readLedger().some((l) => (l.batches ?? []).includes(arg))) {
    console.log(
      `${arg} is in the ledger already: clips saved again, not charged again`,
    );
    process.exit(missing.length ? 1 : 0);
  }
  const line = appendRun(
    runLine({
      item,
      path: "names-tryout",
      model: MODEL,
      voice: VOICE,
      batches: [arg],
      asked: list.length,
      clips,
      replaced: [],
      recut: [],
      inTokens: null,
      source: "names-tryout.mjs",
      pricedAt: job.metadata?.endTime,
    }),
  );
  settle(arg, line.usd);
  console.log(
    `saved ${clips.length}; $${line.usd.toFixed(3)} (${AUDIO_TOKENS_PER_SEC} tokens/s)`,
  );
} else {
  console.log("submit <spec.json> | fetch <batches/ID> --for <item>");
}
