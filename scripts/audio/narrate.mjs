#!/usr/bin/env node
// Voice a path's narration in the Whole Story voice (Gemini Flash TTS,
// Sulafat) through the Gemini Batch API (half price). One clip per spoken
// line; a line is re-voiced only when its words change.
//
// What is spoken, per stop: the narration file's lines (content/paths/
// narration/<path>.json: welcome, arcIntro, picture, leadIns, quizIntro, modeOffer (the first stop's),
// explorerRecap, spotlight, reflectStop, handoff, and art: each slide
// picture's part by its file), plus, read straight from the path so
// they never drift from the page: the stop's opening paragraph (its recap),
// the bridge before and after, the world around the story, See it's
// caption, the Reflect question, and each idea's deck text (its body). Per
// path: the award, arc awards, the closing lesson, the lines for a
// checkpoint (check, checkExplorer), a Review due (review) and the reflect
// stop where a stop has none (reflectStop), and each idea's invitation into
// its Go further (further, by idea id).
//
// A deep dive is voiced the same way under the id dive-<dive> (dive-narration):
// its lines come from dive-lines.mjs, its clips go to public/audio/dives/<dive>/
// and its manifest to data/audio/narration/dive-<dive>.json.
//
// The questions are voiced the same way under the id questions
// (questions-read-aloud): question-lines.mjs, public/audio/questions/ and
// data/audio/narration/questions.json, one set for every place they are asked.
//
// Usage:
//   node scripts/audio/narrate.mjs lines <path>            what would be voiced, and a cost estimate
//   node --env-file=.env scripts/audio/narrate.mjs submit <path> [--only <prefix>[,<prefix>...]]
//   (refused when it would pass Myrtle's Gemini budget: scripts/gemini/budget.mjs)
//   node --env-file=.env scripts/audio/narrate.mjs fetch <path> <batches/ID> --for <item> [--only <key prefix>] [--why "reason"]
//   (--for names the status item the run is for; --why says why clips with
//   unchanged words are voiced again. Each fetch adds its line to
//   data/audio/voicing-ledger.jsonl: npm run audio:ledger)
//   then: node ~/Dev/studio/kit/heavy.mjs run myrtle align-narration -- <venv>/bin/python -I scripts/audio/align-narration.py <path>
//   (trims the spoken lead off each clip and times every word)
//
// Output: public/audio/paths/<path>/<key>.mp3 and the manifest
// data/audio/narration/<path>.json ({ key: { src, hash, ms, text } }).
// Each clip fades in over 30 ms and out over 80 ms with 120 ms of silence
// at each end (narration-clip.mjs), and one far longer than its words is
// refused, never saved.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  choicePausesMs,
  listPausesMs,
  tooLong,
  voicedClip,
} from "./narration-clip.mjs";
import { stamp } from "./clip-versions.mjs";
import { sendBatches } from "./send-batches.mjs";
import {
  NOT_PROCESSED,
  SENT,
  appendRun,
  appendSent,
  readLedger,
  replacedWhy,
  runLine,
  waiting,
} from "./voicing-ledger.mjs";
import { openRun, settle, summary, takeOk, tally } from "../gemini/budget.mjs";
import {
  AUDIO_TOKENS_PER_SEC,
  batchEnds,
  usdPerSec,
} from "../gemini/prices.mjs";
import { misread, pronounced, spoken } from "./spoken.mjs";
import { diveLines } from "./dive-lines.mjs";
import { QUESTIONS, questionLines } from "./question-lines.mjs";

const API = "https://generativelanguage.googleapis.com/v1beta";
const MODEL = "gemini-3.8-flash-tts";
const VOICE = "Sulafat";
// The direction, as short as it can be (narration-reads-prompt). This TTS
// model speaks whatever it is sent: the old style note ("Read this aloud as
// the narrator of a Bible story path: warm and unhurried, ...") was read out
// at the head of every clip, 11 to 13 s, sent as a lead or as a part of its
// own, and a system instruction is refused (invalid argument). "Say warmly:"
// is spoken too, under a second and then a pause, so scripts/audio/
// align-narration.py trims every clip just before its first word.
const LEAD = "Say warmly: ";
// ~2.2 words a second paid for, the lead and the silences counted (for the
// estimate; measured on the questions pilot. narration-clip.mjs judges each
// clip at 2.6); the price is the day's (scripts/gemini/prices.mjs).
const WORDS_PER_SEC = 2.2;

const read = (p) => JSON.parse(readFileSync(p, "utf8"));
const [robOk, argv] = takeOk(process.argv.slice(2));
const [cmd, pathId, ...rest] = argv;
const dive = pathId?.startsWith("dive-") ? pathId.slice(5) : null;
// clips in a batch; a question's are short (about 9 s), and 6,000 of them in
// forties would be 150 batches, past the 100 Gemini lets wait at once
const CHUNK = pathId === QUESTIONS ? 150 : 40;
if (!cmd || !pathId) {
  console.error("usage: narrate.mjs lines|submit|fetch <path> [...]");
  process.exit(1);
}

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// A path's ideas are a book's or, on a topic path like How We Got the
// Bible, Beyond's (content/beyond/<topic>/ideas).
function ideaFile(id) {
  for (const dir of ideaDirs()) {
    const f = `${dir}/${id}.json`;
    if (existsSync(f)) return f;
  }
  return null;
}
let dirs;
function ideaDirs() {
  const ls = (d) =>
    execFileSync("ls", [d], { encoding: "utf8" }).split("\n").filter(Boolean);
  dirs ??= [
    ...ls("content/books").map((b) => `content/books/${b}/ideas`),
    ...ls("content/beyond").map((t) => `content/beyond/${t}/ideas`),
  ];
  return dirs;
}

/** What the mode offer says after its path's own first sentence
 * (narration-quiz-invite-voice): Rob's words, as ModeOffer shows them. */
const MODE_OFFER_TAIL =
  "Now we have a challenge for you. If you'd like to earn the gilt stamp in your passport for this stop and every other, take the Scholar's path: a few questions at each idea, to hold on to what you're learning. Answer them right and the gilt is yours, and you can always come back and try again. Or you can simply explore. You'll collect a traveller's stamp at each stop, and we'll track your progress either way. Choose below. You can change it any time in Settings, under Questions.";

/** Every line the path speaks, keyed `<stop>/<part>`, `_path/<part>`, `_idea/<id>`. */
function lines() {
  if (dive) return divesLines();
  if (pathId === QUESTIONS)
    return questionLines().map(({ key, text }) => ({
      key,
      said: spoken(text),
      text: pronounced(spoken(text)),
    }));
  const p = read(`content/paths/${pathId}.json`);
  const n = read(`content/paths/narration/${pathId}.json`);
  const out = [];
  const add = (key, text) =>
    text &&
    out.push({ key, said: spoken(text), text: pronounced(spoken(text)) });
  add("_path/award", n.award);
  // the first-visit line naming the narration's choices (narration-options)
  add("_path/options", n.options);
  for (const [arc, t] of Object.entries(n.arcAwards ?? {}))
    add(`_path/arc-${arc}`, t);
  // the lines that lead into an aside, a few wordings a kind, shared by the
  // path's stops in turn (path-narration-aside-leadins)
  for (const [kind, list] of Object.entries(n.asides ?? {}))
    (list ?? []).forEach((t, i) => add(`_path/aside-${kind}-${i + 1}`, t));
  add("_path/lesson", p.lesson);
  // a checkpoint's line where the stop has no opening of its own for the
  // reader's mode, and Review's when it is due (path-narration-every-slide)
  add("_path/check", n.check);
  add("_path/check-explorer", n.checkExplorer);
  add("_path/review", n.review);
  // the stop after Reflect's question where a stop has none of its own
  // (path-narration-pauses), and each idea's invitation into its Go further
  // (path-narration-go-further-pause)
  const stops = [...p.sessions, ...(p.sideStops ?? [])];
  // only where a stop has no reflect stop of its own: else no stop plays it
  // (narration-keys.ts, narration-pipeline-checks)
  if (stops.some((s) => !n.stops?.[s.id]?.reflectStop))
    add("_path/reflect-stop", n.reflectStop);
  for (const [id, t] of Object.entries(n.further ?? {}))
    add(`_further/${id}`, t);
  // the road's last stop says the award, not a hand-off
  const last = p.sessions.at(-1)?.id;
  const ideas = new Set();
  for (const s of stops) {
    const say = n.stops?.[s.id] ?? {};
    for (const part of ["welcome", "arcIntro", "picture"])
      add(`${s.id}/${slug(part)}`, say[part]);
    // the paragraph under the stop's title, as written, for every reader
    // (path-narration-opening-read)
    add(`${s.id}/recap`, s.recap);
    add(`${s.id}/bridge-before`, s.bridge?.before);
    // the world around the story, read where it sits under Where we are
    // (narration-world-paragraph)
    add(`${s.id}/world`, s.world);
    for (const [ref, t] of Object.entries(say.leadIns ?? {}))
      add(`${s.id}/lead-in-${slug(ref)}`, t);
    for (const part of ["quizIntro", "explorerRecap"])
      add(`${s.id}/${slug(part)}`, say[part]);
    // the path's first stop offers the mode at its first checkpoint: its
    // own first sentence, then the shared offer
    if (s.id === p.sessions[0]?.id && say.modeOffer)
      add(`${s.id}/modeoffer`, `${say.modeOffer} ${MODE_OFFER_TAIL}`);
    // See it's caption, as written, and the narrator's own words on the
    // spotlight (path-narration-every-slide)
    add(`${s.id}/see-it`, s.seeIt?.caption);
    add(`${s.id}/spotlight`, say.spotlight);
    // each slide picture's part, by its file (slide-art-narration; the key
    // is stop-narration.ts's artKey)
    for (const [src, t] of Object.entries(say.art ?? {}))
      add(
        `${s.id}/art-${slug(src.replace(/^\/art\//, "").replace(/\.\w+$/, ""))}`,
        t,
      );
    add(`${s.id}/bridge-after`, s.bridge?.after);
    add(`${s.id}/reflect`, s.reflect);
    add(`${s.id}/reflect-stop`, say.reflectStop);
    if (s.id !== last) add(`${s.id}/handoff`, say.handoff);
    for (const id of s.ideas ?? []) ideas.add(id);
  }
  for (const id of ideas) {
    const f = ideaFile(id);
    if (!f) throw new Error(`idea ${id} not found`);
    const idea = read(f);
    // a title already ending in ? or ! is said as it is ('Is there no God
    // in Israel?', never '?.': narration-pipeline-checks)
    const title = /[.?!]["'’”]?$/.test(idea.title)
      ? idea.title
      : `${idea.title}.`;
    add(`_idea/${id}`, [title, ...(idea.body ?? [])].join(" "));
    // its Go further read aloud, where the narration file has its lines
    // (go-further-narrated): the invitation, each section's lead-in and the
    // hand-off as written; More to know's paragraphs and each Evidence line
    // (its debated positions after it, each by its label) as shown, in the
    // page's Evidence order (sourced claims first, evidenceOrder)
    const fr = n.furtherRead?.[id];
    if (!fr) continue;
    // its footnote marks are the page's superscripts, never said
    const bare = (t) => t.replace(/\[\^[^\]]+\]/g, "");
    add(`_further/${id}/invite`, fr.invite);
    for (const part of ["more", "passage", "evidence", "handoff"])
      add(`_further/${id}/${part}`, fr[part]);
    (idea.deeper ?? []).forEach((t, i) =>
      add(`_further/${id}/deeper-${i + 1}`, bare(t)),
    );
    const claims = idea.claims ?? [];
    const sourced = (c) =>
      (c.sources ?? []).length > 0 ||
      (c.positions ?? []).some((p) => (p.sources ?? []).length > 0);
    [...claims.filter(sourced), ...claims.filter((c) => !sourced(c))].forEach(
      (c, i) =>
        add(
          `_further/${id}/claim-${i + 1}`,
          bare(
            [
              c.text,
              ...(c.positions ?? []).map((p) => `${p.label}: ${p.text}`),
            ].join(" "),
          ),
        ),
    );
  }
  return out;
}

const hash = (t) =>
  createHash("sha256")
    .update(`${MODEL}|${VOICE}|${LEAD}|${t}`)
    .digest("hex")
    .slice(0, 16);
/** A dive's lines, spoken as a path's are. */
function divesLines() {
  const missing = [];
  const out = diveLines(dive, { missing }).map(({ key, text }) => ({
    key,
    said: spoken(text),
    text: pronounced(spoken(text)),
  }));
  if (missing.length)
    throw new Error(
      `${pathId}: ${missing.length} narrator lines unwritten: ${missing.slice(0, 5).join(" ")}`,
    );
  return out;
}

const manifestFile = `data/audio/narration/${pathId}.json`;
const manifest = () => (existsSync(manifestFile) ? read(manifestFile) : {});

/** --only: a key prefix, or several joined by commas. */
const onlyKey = (only, key) => only.split(",").some((p) => key.startsWith(p));

function todo(only) {
  const m = manifest();
  // a line in a batch sent and not fetched yet is already paid for
  const sent = waiting(pathId);
  return lines().filter(
    (l) =>
      !sent.has(`${l.key} ${hash(l.text)}`) &&
      (!only || onlyKey(only, l.key)) &&
      (m[l.key]?.hash !== hash(l.text) ||
        !existsSync(path.join("public", m[l.key].src))),
  );
}

function estimate(ls) {
  const words = ls.reduce((a, l) => a + l.text.split(" ").length, 0);
  const secs = words / WORDS_PER_SEC;
  return {
    words,
    minutes: Math.round(secs / 60),
    usd: secs * usdPerSec(batchEnds(), MODEL),
  };
}

const key = process.env.GEMINI_API_KEY;
const headers = { "Content-Type": "application/json", "x-goog-api-key": key };

/**
 * One submit a path at a time: two at once would pick the same lines and pay
 * for both. A lock a crash left behind is removed by hand: taking it over
 * here would let two submits take it at once.
 */
function lockSubmit() {
  const file = path.join(os.tmpdir(), `myrtle-voicing-${pathId}.lock`);
  try {
    writeFileSync(file, String(process.pid), { flag: "wx" });
  } catch {
    throw new Error(
      `another submit of ${pathId} is running, or one crashed. If process ${readFileSync(file, "utf8")} is gone, delete ${file} and run this again`,
    );
  }
  process.on("exit", () => rmSync(file, { force: true }));
}

async function submit() {
  lockSubmit();
  // it must be writable before anything is paid for
  appendFileSync(SENT, "");
  const at = rest.indexOf("--only");
  const only = at < 0 ? null : rest[at + 1];
  if (at >= 0 && (!only || only.startsWith("--")))
    throw new Error("--only needs a key prefix, e.g. --only at-sinai/");
  const ls = todo(only);
  if (!ls.length)
    return console.log("Nothing to voice: every clip is current.");
  if (/pro/i.test(MODEL)) throw new Error("Myrtle voices on Flash only.");
  const requests = ls.map((l) => ({
    request: {
      contents: [{ parts: [{ text: `${LEAD}${l.text}` }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } },
        },
      },
    },
    // What was sent, so a line edited while the batch runs is re-voiced.
    metadata: { key: l.key, hash: hash(l.text), text: l.text },
  }));
  // Batches of CHUNK clips: a whole path's audio comes back as nearly a
  // gigabyte of base64, more than one JSON string can hold.
  const fetchLine = (names) =>
    `then: node --env-file=.env scripts/audio/narrate.mjs fetch ${pathId} ${names.join(" ")} --for <item>`;
  const e = estimate(ls);
  const run = openRun({
    kind: "voice",
    what: `narration ${pathId}`,
    model: MODEL,
    service: "batch",
    usd: e.usd,
    ok: robOk,
  });
  const names = await sendBatches(
    Math.ceil(requests.length / CHUNK),
    async (n) => {
      const i = n * CHUNK;
      const { usd } = estimate(ls.slice(i, i + CHUNK));
      const { json: job } = await run.post({
        usd,
        body: {
          batch: {
            display_name: `myrtle-narration-${pathId}-${n + 1}`,
            input_config: {
              requests: { requests: requests.slice(i, i + CHUNK) },
            },
          },
        },
      });
      // on disk before the next is sent: these lines are paid for now
      const line = {
        date: new Date().toISOString(),
        path: pathId,
        batch: job.name,
        usd: Math.round(usd * 1e4) / 1e4,
        lines: Object.fromEntries(
          requests
            .slice(i, i + CHUNK)
            .map(({ metadata: d }) => [d.key, d.hash]),
        ),
      };
      try {
        appendSent(line);
      } catch (e) {
        console.error(
          `${job.name} was sent (paid) but not recorded: add this line to ${SENT} before another submit:\n${JSON.stringify(line)}`,
        );
        throw e;
      }
      return job.name;
    },
    fetchLine,
  );
  run.close();
  console.log(
    `${names.length} batches, ${ls.length} clips, ~${e.minutes} min, ~$${e.usd.toFixed(2)}`,
  );
  console.log(fetchLine(names));
}

/** A flag's value (`--for x`), and the args without the flag and its value. */
function flag(args, name) {
  const at = args.indexOf(name);
  if (at < 0) return [null, args];
  const v = args[at + 1];
  if (!v || v.startsWith("--") || v.startsWith("batches/"))
    throw new Error(`${name} needs a value`);
  return [v, args.filter((x, i) => i !== at && i !== at + 1)];
}

async function fetchBatches() {
  let args = rest;
  let only, item, why;
  [only, args] = flag(args, "--only");
  [item, args] = flag(args, "--for");
  [why, args] = flag(args, "--why");
  // every run's cost is kept (voicing-usage-ledger): name what it was for
  if (!item)
    throw new Error("fetch needs --for <item>, the status item it voices for");
  const names = [...new Set(args)];
  if (!names.length)
    throw new Error("fetch needs the batch names submit printed");
  // a batch already in the ledger was paid for once: fetched again (--only,
  // a retry) its clips are re-cut, never paid for or thrown away again
  const logged = new Set(readLedger().flatMap((l) => l.batches ?? []));
  for (const name of names) {
    await fetchBatch(name, {
      only,
      because: why,
      item,
      paid: logged.has(name),
    });
    logged.add(name);
  }
}

/** What a response holds: its key, its audio (or none) and what it cost. */
function response(r) {
  const k = r.metadata?.key;
  const part = r.response?.candidates?.[0]?.content?.parts?.find(
    (p) => p.inlineData ?? p.inline_data,
  );
  const data = part && (part.inlineData ?? part.inline_data);
  const rate = Number(/rate=(\d+)/.exec(data?.mimeType ?? "")?.[1] ?? 24000);
  const usage = r.response?.usageMetadata ?? {};
  // what was paid for: the audio tokens Gemini counts, else the PCM's
  // length (base64: 3 bytes in 4 characters, 2 bytes a sample)
  const sec = usage.candidatesTokenCount
    ? usage.candidatesTokenCount / AUDIO_TOKENS_PER_SEC
    : data
      ? (data.data.length * 0.75) / 2 / rate
      : 0;
  return { k, data, rate, sec, inTokens: usage.promptTokenCount ?? 0 };
}

/**
 * One batch: its clips shaped, judged and saved, and its line in the
 * ledger (voicing-usage-ledger), written even when the fetch stops part
 * way. A new batch counts every response it paid for before any is shaped
 * (one never shaped is refused, "not processed"); a batch already in the
 * ledger (`paid`) counts nothing again and records what it re-cut.
 */
async function fetchBatch(name, { only, because, item, paid }) {
  let job;
  for (;;) {
    const res = await fetch(`${API}/${name}`, { headers });
    job = await res.json();
    if (!res.ok)
      throw new Error(`${name}: ${JSON.stringify(job).slice(0, 400)}`);
    const state = job.metadata?.state ?? job.state ?? "";
    if (/SUCCEEDED/.test(state)) break;
    if (/FAILED|CANCELLED|EXPIRED/.test(state)) {
      // nothing came back, so its lines may be sent again
      appendSent({
        date: new Date().toISOString(),
        batch: name,
        failed: state,
      });
      // one cancelled or expired may have been paid for in part, so it stays
      // in the budget at its estimate
      if (/FAILED/.test(state)) settle(name, 0);
      throw new Error(`${name}: ${state}`);
    }
    console.log(new Date().toISOString().slice(11, 19), state);
    await new Promise((r) => setTimeout(r, 60_000));
  }
  const out = job.response ?? job.metadata?.output ?? {};
  let list = out.inlinedResponses ?? [];
  if (!Array.isArray(list)) list = list.inlinedResponses ?? [];
  const all = list.map((r) => ({ r, ...response(r) }));
  // the whole batch is paid for, --only or not
  const clips = paid
    ? []
    : all.map(({ k, data, sec }) =>
        k && data
          ? { key: k, sec, keptSec: null, refused: NOT_PROCESSED }
          : { key: k ?? "?", sec, keptSec: null, noAudio: true },
      );
  const replaced = [];
  const recut = [];
  const refusedAgain = [];
  const byKey = new Map(lines().map((l) => [l.key, l]));
  const m = manifest();
  const tmp = mkdtempSync(path.join(os.tmpdir(), "narrate-"));
  const dir =
    pathId === QUESTIONS
      ? "public/audio/questions"
      : dive
        ? `public/audio/dives/${dive}`
        : `public/audio/paths/${pathId}`;
  let saved = 0;
  const refused = [];
  try {
    for (const [i, { r, k, data, rate }] of all.entries()) {
      // --only: take just those clips from the batch again (a clip cut wrong)
      if (only && !onlyKey(only, k ?? "")) continue;
      if (!k || !data) {
        console.error(
          `${k}: no audio`,
          JSON.stringify(r.error ?? r).slice(0, 200),
        );
        continue;
      }
      const clip = clips[i] ?? {};
      const pcm = path.join(tmp, "clip.pcm");
      writeFileSync(pcm, Buffer.from(data.data, "base64"));
      const file = `${dir}/${k.replace("/", "--")}.mp3`;
      // encoded beside the pcm and judged there: a refused clip never
      // replaces the published one
      const made = path.join(tmp, "clip.mp3");
      // the one step every voicing download goes through: CLIP_FILTER, the
      // model's static cut off the end, encoded (narration-clip-tail-static)
      voicedClip(readFileSync(pcm), rate, made);
      const ms = Math.round(
        Number(
          execFileSync(
            "ffprobe",
            [
              "-v",
              "error",
              "-show_entries",
              "format=duration",
              "-of",
              "csv=p=0",
              made,
            ],
            { encoding: "utf8" },
          ),
        ) * 1000,
      );
      const sent = r.metadata ?? {};
      const text = sent.text ?? byKey.get(k)?.text ?? "";
      const why = tooLong(
        ms,
        text,
        pathId !== QUESTIONS
          ? 0
          : k.endsWith("-ask")
            ? choicePausesMs(text)
            : listPausesMs(text),
      );
      if (why) {
        // never saved: it spoke something it wasn't given (its instructions)
        console.error(`${k}: refused, ${why}`);
        refused.push(k);
        clip.refused = why;
        if (paid) refusedAgain.push({ key: k, why });
        continue;
      }
      const h = sent.hash ?? hash(text);
      const was = m[k];
      mkdirSync(path.dirname(file), { recursive: true });
      copyFileSync(made, file);
      m[k] = { src: `/${file.replace(/^public\//, "")}`, hash: h, ms, text };
      saved++;
      // in the ledger only once it is published: a re-cut is matched to its
      // paid take by the totals (which also see the take it displaced); a
      // new take throws away the clip it saved over
      if (paid)
        recut.push({
          key: k,
          keptSec: ms / 1000,
          hash: h,
          // (its own take, if it was, is matched and left alone by the totals)
          wasSec: was ? was.ms / 1000 : null,
        });
      else if (was)
        replaced.push({
          key: k,
          sec: was.ms / 1000,
          why: replacedWhy(was.text, text, because ?? undefined),
        });
      Object.assign(clip, { keptSec: ms / 1000, refused: null, hash: h });
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
    // the ledger, then the manifest, follow every clip saved, even when a
    // later one stopped the fetch (the ledger first: a paid batch is never
    // lost to a manifest that can't be written)
    try {
      if (clips.length || recut.length || refusedAgain.length) {
        const line = appendRun(
          runLine({
            item,
            path: pathId,
            model: MODEL,
            voice: VOICE,
            batches: [name],
            asked: paid ? 0 : all.length,
            clips,
            replaced,
            recut,
            refusedAgain,
            inTokens: paid ? null : all.reduce((a, x) => a + x.inTokens, 0),
            source: "narrate.mjs",
            pricedAt: job.metadata?.endTime,
          }),
        );
        if (!paid) settle(name, line.usd);
        console.log(
          paid
            ? `ledger: ${recut.length} clips re-cut from ${name}, logged before`
            : `ledger: ${line.saved} kept, ${line.refused.length} refused, ${line.replaced.length} replaced, ${line.audioSec} s of audio, $${line.usd.toFixed(2)}`,
        );
      }
    } finally {
      // the manifest is written even if the ledger can't be
      const sorted = Object.fromEntries(
        Object.entries(m).sort(([a], [b]) => a.localeCompare(b)),
      );
      // a new take is a new URL (clip-versions)
      stamp(sorted);
      mkdirSync(path.dirname(manifestFile), { recursive: true });
      writeFileSync(manifestFile, JSON.stringify(sorted, null, 1) + "\n");
    }
  }
  console.log(`saved ${saved} of ${list.length} clips; ${manifestFile}`);
  if (refused.length)
    console.log(
      `${refused.length} refused as too long; voice them again: ${refused.join(" ")}`,
    );
}

if (cmd === "lines" && rest.includes("--json")) {
  // every line as spoken, and nothing else, for a draft of the script
  // before it is voiced
  console.log(JSON.stringify(lines()));
} else if (cmd === "lines") {
  const all = lines();
  const t = todo(null);
  const e = estimate(t);
  console.log(
    `${all.length} lines, ${waiting(pathId).size} sent and not fetched, ${t.length} to voice: ${e.words} words, ~${e.minutes} min of audio, ~$${e.usd.toFixed(2)} on Batch`,
  );
  console.log(summary(tally(), e.usd));
  if (rest.includes("--list"))
    for (const l of t) console.log(l.key, "|", l.text.slice(0, 90));
  const odd = all.flatMap((l) =>
    misread(l.said).map((w) => `  ${l.key}: ${w}`),
  );
  if (odd.length)
    console.log(
      `${odd.length} spots the narrator may misread (spell them out):\n${odd.join("\n")}`,
    );
  // what the stop scripts play against what is voiced: a reading no lead-in
  // reads, a voiced clip no stop plays, an idea clip the word light can't
  // follow (narration-pipeline-checks); the stop pages' own code, so run
  // apart under the server condition (a dive's player checks its own:
  // dive-narration-player)
  if (!dive && pathId !== QUESTIONS)
    execFileSync(
      "npx",
      [
        "tsx",
        "--conditions=react-server",
        "scripts/audio/narration-keys.ts",
        pathId,
      ],
      { stdio: "inherit" },
    );
} else if (!key) {
  console.error("Set GEMINI_API_KEY (node --env-file=.env). Never commit it.");
  process.exit(1);
} else if (cmd === "submit") await submit();
else if (cmd === "fetch") await fetchBatches();
else throw new Error(`unknown command ${cmd}`);
