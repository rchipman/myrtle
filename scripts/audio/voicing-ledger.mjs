#!/usr/bin/env node
// What every Gemini voicing run cost and what came of it (voicing-usage-ledger,
// Rob 2026-12-21: "keep track of what we used and didnt use as it related to
// generate voicings so we can see how effcient we are being").
//
// data/audio/voicing-ledger.jsonl holds one line a run: what was asked for,
// what came back, what was kept, what was refused, which published clips it
// replaced (thrown away) and why, and what it cost at the Batch rate. Every
// voicing script appends its line through appendRun (narration-clip.test.ts
// fails on one that doesn't). Runs from before the ledger are backfilled from
// git history of the narration manifests and data/names/voiced.json, marked
// `estimate: true`.
//
// Usage:
//   npm run audio:ledger              totals, and the report's section
//   npm run audio:ledger -- backfill  rebuild the estimated lines from git
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const LEDGER = "data/audio/voicing-ledger.jsonl";
/** Rob's copy, a section of it (between the markers) is written each time. */
export const REPORT = path.join(
  os.homedir(),
  "Projects/tfl/product/myrtle/reports/voicing-usage.md",
);

/** Gemini Flash TTS: 25 audio tokens a second of speech. */
export const AUDIO_TOKENS_PER_SEC = 25;
/**
 * Batch price of an audio token: $4.50 a million, half the $9 list price
 * (through 2026-12-31). The text sent is billed too, at well under 1% of the
 * audio, so it is counted (inTokens) but not costed.
 */
export const USD_PER_AUDIO_TOKEN = 4.5 / 1e6;
export const USD_PER_SEC = AUDIO_TOKENS_PER_SEC * USD_PER_AUDIO_TOKEN;
/**
 * Backfill only: what a clip ran before it was kept. Each was voiced after
 * "Say warmly: " (about a second, cut by align-narration.py) and trimmed of
 * its silences; the manifest keeps only the length after.
 */
export const LEAD_SEC = 1;

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
export const usd = (sec) => round(sec * USD_PER_SEC, 4);

/** Every line of the ledger, oldest first. */
export function readLedger(file = LEDGER) {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

/**
 * A run's line, from what the voicing script saw. `clips` is one entry a
 * clip it got back: { key, sec (audio returned), keptSec (null when not
 * kept), refused (why, or null), noAudio }. `replaced` is each published
 * clip it saved over: { key, sec, why }.
 */
export function runLine({
  date = new Date().toISOString(),
  item,
  path: pathId,
  model,
  voice,
  batches,
  asked,
  clips,
  replaced = [],
  inTokens = null,
  source,
}) {
  const kept = clips.filter((c) => c.keptSec != null);
  const audioSec = clips.reduce((a, c) => a + (c.sec ?? 0), 0);
  const refused = clips.filter((c) => c.refused);
  return {
    date,
    item,
    path: pathId,
    model,
    voice,
    batches,
    asked,
    returned: clips.filter((c) => !c.noAudio).length,
    saved: kept.length,
    refused: refused.map((c) => ({ key: c.key, why: c.refused })),
    noAudio: clips.filter((c) => c.noAudio).map((c) => c.key),
    audioSec: round(audioSec, 1),
    keptSec: round(
      kept.reduce((a, c) => a + c.keptSec, 0),
      1,
    ),
    // which clips it kept, so a later run's replacing one is charged to it
    keys: kept.map((c) => c.key),
    refusedSec: round(
      refused.reduce((a, c) => a + (c.sec ?? 0), 0),
      1,
    ),
    inTokens,
    usd: usd(audioSec),
    replaced: replaced.map((r) => ({ ...r, sec: round(r.sec, 1) })),
    source,
  };
}

/** Adds a run's line to the ledger (every voicing script, after its fetch). */
export function appendRun(line, file = LEDGER) {
  appendFileSync(file, JSON.stringify(line) + "\n");
  return line;
}

/**
 * Why a published clip was voiced again: its words changed, or the same
 * words were voiced again (`because` says why: a name, a bad cut).
 */
export const replacedWhy = (oldText, newText, because) =>
  because ?? (oldText !== newText ? "rewrite" : "re-voiced, same words");

/**
 * Totals over the ledger, overall, by path and by item. Spent is every
 * second of audio paid for; thrown away is what was refused, plus every
 * kept clip a later run replaced, charged to the item that made it; kept is
 * what is left. Trimmed is the part of a kept clip's audio cut off before it
 * was saved (the spoken lead, the silences, the static).
 */
export function totals(lines) {
  const blank = () => ({
    runs: 0,
    clips: 0,
    saved: 0,
    refused: 0,
    replaced: 0,
    spentSec: 0,
    refusedSec: 0,
    replacedSec: 0,
    trimmedSec: 0,
    spentUsd: 0,
    estimates: 0,
  });
  const all = blank();
  const byPath = {};
  const byItem = {};
  const maker = new Map();
  for (const l of lines) {
    const groups = [
      all,
      (byPath[l.path] ??= blank()),
      (byItem[l.item] ??= blank()),
    ];
    for (const g of groups) {
      g.runs++;
      g.clips += l.returned;
      g.saved += l.saved;
      g.refused += l.refused.length;
      g.spentSec += l.audioSec;
      g.refusedSec += l.refusedSec;
      g.trimmedSec += l.audioSec - l.refusedSec - l.keptSec;
      g.spentUsd += l.usd;
      if (l.estimate) g.estimates++;
    }
    // a replaced clip was paid for by the run that made it: it counts
    // against that run's item (and the path, the same as this run's)
    for (const r of l.replaced) {
      const made = maker.get(`${l.path}|${r.key}`) ?? "before the ledger";
      for (const g of [all, byPath[l.path], (byItem[made] ??= blank())]) {
        g.replaced++;
        g.replacedSec += r.sec;
      }
    }
    for (const k of l.keys ?? []) maker.set(`${l.path}|${k}`, l.item);
  }
  const finish = (g) => {
    const thrownSec = g.refusedSec + g.replacedSec;
    return {
      ...g,
      spentSec: round(g.spentSec, 1),
      refusedSec: round(g.refusedSec, 1),
      replacedSec: round(g.replacedSec, 1),
      trimmedSec: round(g.trimmedSec, 1),
      spentUsd: round(g.spentUsd, 2),
      thrownSec: round(thrownSec, 1),
      thrownUsd: round(usd(thrownSec), 2),
      keptSec: round(g.spentSec - g.trimmedSec - thrownSec, 1),
      keptShare: g.spentSec
        ? round((g.spentSec - g.trimmedSec - thrownSec) / g.spentSec, 3)
        : 0,
    };
  };
  const map = (o) =>
    Object.fromEntries(Object.entries(o).map(([k, g]) => [k, finish(g)]));
  return { all: finish(all), byPath: map(byPath), byItem: map(byItem) };
}

/*
 * Backfill. Every manifest change of a clip's hash is a voicing: a key that
 * is new, or whose hash changed (the old clip thrown away). A change of
 * length alone (a re-cut, the tail fix) is not. data/names/voiced.json
 * holds the 71 names voiced before it had hashes: each new key is a clip.
 */

/** The voicings between two versions of a path's manifest. */
export function manifestDiff(before, after) {
  const voiced = [];
  const replaced = [];
  for (const [key, now] of Object.entries(after)) {
    const was = before[key];
    if (was && was.hash === now.hash) continue;
    voiced.push({ key, keptSec: now.ms / 1000 });
    if (was)
      replaced.push({
        key,
        sec: was.ms / 1000,
        why: replacedWhy(was.text, now.text),
      });
  }
  return { voiced, replaced };
}

const git = (args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    maxBuffer: 1 << 30,
    stdio: ["ignore", "pipe", "ignore"],
  });
const at = (sha, file) => {
  try {
    return JSON.parse(git(["show", `${sha}:${file}`]));
  } catch {
    return {};
  }
};
/** Commits whose subject doesn't name their item. */
const ITEM_OF = { "334a59836": "missing-names" };
/** The item a commit was for, from its subject's "(item-id...)". */
const itemOf = (sha, subject) =>
  ITEM_OF[sha.slice(0, 9)] ??
  /\(([a-z0-9]+(?:-[a-z0-9]+)+)[,):]/.exec(subject)?.[1] ??
  "unknown";

/** A line for each past voicing, from git history, oldest first. */
export function backfillLines() {
  const out = [];
  const log = git([
    "log",
    "--reverse",
    "--format=%H%x09%aI%x09%s",
    "--",
    "data/audio/narration",
    "data/names/voiced.json",
  ])
    .split("\n")
    .filter(Boolean);
  for (const row of log) {
    const [sha, date, subject] = row.split("\t");
    const files = git([
      "show",
      "--format=",
      "--name-only",
      sha,
      "--",
      "data/audio/narration",
      "data/names/voiced.json",
    ])
      .split("\n")
      .filter((f) => f && !f.endsWith(".words.json"));
    for (const file of files) {
      const names = file === "data/names/voiced.json";
      const before = at(`${sha}^`, file);
      const after = at(sha, file);
      const d = names
        ? {
            voiced: Object.entries(after)
              .filter(([k]) => !before[k])
              .map(([key, c]) => ({ key, keptSec: (c.end - c.start) / 1000 })),
            replaced: [],
          }
        : manifestDiff(before, after);
      if (!d.voiced.length) continue;
      out.push({
        ...runLine({
          date,
          item: itemOf(sha, subject),
          path: names ? "_names" : path.basename(file, ".json"),
          model: "gemini-3.8-flash-tts",
          voice: "Sulafat",
          batches: null,
          asked: d.voiced.length,
          clips: d.voiced.map((v) => ({
            ...v,
            sec: v.keptSec + LEAD_SEC,
          })),
          replaced: d.replaced,
          source: `backfill ${sha.slice(0, 9)}`,
        }),
        // what was refused or came back empty then was never written down
        refused: [],
        estimate: true,
      });
    }
  }
  return out;
}

/** The ledger with its estimated lines rebuilt and its real ones kept. */
export function backfill(file = LEDGER) {
  const real = readLedger(file).filter((l) => !l.estimate);
  const lines = [...backfillLines(), ...real].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  writeFileSync(file, lines.map((l) => JSON.stringify(l)).join("\n") + "\n");
  return lines;
}

const min = (sec) => `${round(sec / 60, 1)} min`;
const money = (n) => `$${n.toFixed(2)}`;
const pct = (n) => `${Math.round(n * 100)}%`;

/** The totals as Markdown: the report's section and what the CLI prints. */
export function section(lines, t = totals(lines)) {
  const a = t.all;
  const row = (name, g) =>
    `| ${name} | ${g.runs} | ${g.saved} | ${g.refused} | ${g.replaced} | ${min(g.spentSec)} | ${money(g.spentUsd)} | ${money(g.thrownUsd)} | ${pct(g.keptShare)} |`;
  const head = [
    "| | Runs | Clips kept | Refused | Replaced later | Audio paid for | Spent | Thrown away | Kept |",
    "|---|--:|--:|--:|--:|--:|--:|--:|--:|",
  ];
  const sorted = (o) =>
    Object.entries(o).sort(([, x], [, y]) => y.spentUsd - x.spentUsd);
  return [
    `Updated ${new Date().toISOString().slice(0, 10)} from ${LEDGER} (${lines.length} runs, ${a.estimates} of them estimated from git history).`,
    "",
    `**Spent ${money(a.spentUsd)}** on ${min(a.spentSec)} of audio. Kept ${min(a.keptSec)} (${pct(a.keptShare)}); thrown away ${min(a.thrownSec)} (${money(a.thrownUsd)}): ${a.refused} clips refused as too long (${min(a.refusedSec)}) and ${a.replaced} replaced by a later voicing (${min(a.replacedSec)}); trimmed off kept clips (the spoken lead, silences, the static) ${min(a.trimmedSec)}.`,
    "",
    "Estimated runs (from before the ledger) assume each clip ran a second longer than kept, for its spoken lead, and record no refusals, which were never written down.",
    "",
    "### By item",
    "",
    ...head,
    ...sorted(t.byItem).map(([k, g]) => row(k, g)),
    "",
    "### By path",
    "",
    ...head,
    ...sorted(t.byPath).map(([k, g]) => row(k, g)),
  ].join("\n");
}

const START = "<!-- voicing-ledger: written by npm run audio:ledger -->";
const END = "<!-- /voicing-ledger -->";

/** Puts the section in the report, between its markers, keeping the rest. */
export function writeReport(text, file = REPORT) {
  const block = `${START}\n${text}\n${END}`;
  const was = existsSync(file)
    ? readFileSync(file, "utf8")
    : "# Voicing usage\n\nWhat each Gemini voicing run made, kept and threw away (voicing-usage-ledger).\n\n";
  const from = was.indexOf(START);
  const to = was.indexOf(END);
  const next =
    from >= 0 && to > from
      ? was.slice(0, from) + block + was.slice(to + END.length)
      : `${was.trimEnd()}\n\n${block}\n`;
  writeFileSync(file, next);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "backfill") {
    const lines = backfill();
    console.log(
      `${lines.filter((l) => l.estimate).length} past runs estimated; ${LEDGER}`,
    );
  }
  const lines = readLedger();
  const text = section(lines);
  console.log(text);
  if (existsSync(path.dirname(REPORT))) {
    writeReport(text);
    console.log(`\n${REPORT}`);
  }
}
