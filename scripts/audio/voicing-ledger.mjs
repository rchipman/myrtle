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
import { usdPerSec } from "../gemini/prices.mjs";

export const LEDGER = "data/audio/voicing-ledger.jsonl";
/** Rob's copy, a section of it (between the markers) is written each time. */
export const REPORT = path.join(
  os.homedir(),
  "Projects/tfl/product/myrtle/reports/voicing-usage.md",
);

/**
 * Backfill only: what a clip ran before it was kept. Each was voiced after
 * "Say warmly: " (about a second, cut by align-narration.py) and trimmed of
 * its silences; the manifest keeps only the length after.
 */
export const LEAD_SEC = 1;

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
/**
 * What a run's audio cost on Batch, at the price of its day (prices.mjs).
 * The text sent is billed too, at about 1% of the audio, so it is counted
 * (inTokens) but not costed.
 */
export const usd = (sec, when, model) => round(sec * usdPerSec(when, model), 4);
/** A run's price a second: what it paid, or its day's where it paid nothing. */
const rate = (l) =>
  l.audioSec ? l.usd / l.audioSec : usdPerSec(l.date, l.model);

/** Every line of the ledger, oldest first. */
export function readLedger(file = LEDGER) {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

/**
 * Every batch as it is sent (questions-read-aloud-rollout): what it was for
 * and the lines it holds ({ key: hash }), written before the next one goes. A
 * line is paid for when it is sent, so one in a batch not fetched yet is never
 * sent again.
 */
/** Why the ledger refuses a clip its fetch never got to. */
export const NOT_PROCESSED = "not processed";
export const SENT = "data/audio/voicing-sent.jsonl";
export const readSent = (file = SENT) => readLedger(file);
export const appendSent = (line, file = SENT) =>
  appendFileSync(file, JSON.stringify(line) + "\n");

/**
 * The lines of a path that a sent batch holds and no fetch has brought back:
 * a Set of `<key> <hash>`. A line leaves it when the ledger says what came of
 * it (kept, refused, no audio), or when Gemini failed its batch (a `failed`
 * line: nothing came, nothing was paid). One a fetch never got to (--only, a
 * fetch that stopped part way) stays: its audio is still in the batch.
 */
export function waiting(pathId, sent = readSent(), ledger = readLedger()) {
  const failed = new Set(sent.filter((l) => l.failed).map((l) => l.batch));
  const settled = new Set(
    ledger.flatMap((l) =>
      [
        ...Object.keys(l.kept ?? {}),
        ...Object.keys(l.recut ?? {}),
        ...(l.refused ?? [])
          .filter((r) => r.why !== NOT_PROCESSED)
          .map((r) => r.key),
        ...(l.refusedAgain ?? []).map((r) => r.key),
        ...(l.noAudio ?? []),
      ].flatMap((k) => (l.batches ?? []).map((b) => `${b} ${k}`)),
    ),
  );
  return new Set(
    sent
      .filter((l) => l.path === pathId && l.lines && !failed.has(l.batch))
      .flatMap((l) =>
        Object.entries(l.lines)
          .filter(([k]) => !settled.has(`${l.batch} ${k}`))
          .map(([k, h]) => `${k} ${h}`),
      ),
  );
}

/**
 * A run's line, from what the voicing script saw. `clips` is one entry a
 * clip it got back: { key, sec (audio returned), keptSec (null when not
 * kept), hash (of what was kept), refused (why, or null), noAudio }. `replaced` is each published
 * clip it saved over: { key, sec, why }. `recut` is each clip a fetch of a
 * batch already in the ledger saved again, paid for by that batch's line:
 * { key, keptSec, hash, wasSec (the published clip it saved over, if another) }.
 * `refusedAgain` is each clip such a fetch refused ({ key, why }): counted and
 * paid for already, so it only settles the line (`waiting`).
 */
export function runLine({
  date = new Date().toISOString(),
  // when Gemini did the work, if that was before the fetch: the price's day
  pricedAt = date,
  item,
  path: pathId,
  model,
  voice,
  batches,
  asked,
  clips,
  replaced = [],
  recut = [],
  refusedAgain = [],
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
    refused: refused.map((c) => ({
      key: c.key,
      why: c.refused,
      sec: round(c.sec ?? 0, 2),
    })),
    noAudio: clips.filter((c) => c.noAudio).map((c) => c.key),
    audioSec: round(audioSec, 1),
    keptSec: round(
      kept.reduce((a, c) => a + c.keptSec, 0),
      1,
    ),
    // each clip it kept, its length then and its hash: a later run that
    // replaces one is charged to this run, and the totals read a clip's
    // length now (after align-narration.py cut its lead) while it is live
    kept: Object.fromEntries(
      kept.map((c) => [c.key, [round(c.keptSec, 2), c.hash ?? null]]),
    ),
    refusedSec: round(
      refused.reduce((a, c) => a + (c.sec ?? 0), 0),
      1,
    ),
    inTokens,
    usd: usd(audioSec, pricedAt, model),
    replaced: replaced.map((r) => ({ ...r, sec: round(r.sec, 1) })),
    ...(recut.length && {
      recut: Object.fromEntries(
        recut.map((c) => [
          c.key,
          [round(c.keptSec, 2), c.hash ?? null, c.wasSec ?? null],
        ]),
      ),
    }),
    ...(refusedAgain.length && { refusedAgain }),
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
 * kept clip a later run replaced, charged to the item that made it at the
 * price it was made at; kept is
 * what is left. Trimmed is the part of a kept clip's audio cut before it
 * was published (the spoken lead, the silences, the static). `live(path,
 * key, hash)` gives a clip's length as published now, or null when that
 * clip is gone (liveSec reads the manifests); a replaced clip's length is
 * the one its replacing run saw. A re-cut (a batch fetched again) costs
 * nothing: it gives the clip it re-saved its new length, or, where the
 * first fetch refused or never shaped it, moves it from refused to kept.
 */
/**
 * @param {any[]} lines
 * @param {(path: string, key: string, hash: string | null) => number | null} [live]
 */
export function totals(lines, live = () => null) {
  const blank = () => ({
    runs: 0,
    clips: 0,
    saved: 0,
    refused: 0,
    replaced: 0,
    spentSec: 0,
    refusedSec: 0,
    replacedSec: 0,
    thrownUsd: 0,
    madeSec: 0,
    spentUsd: 0,
    estimates: 0,
  });
  const all = blank();
  const byPath = {};
  const byItem = {};
  // every clip kept: its groups and its length as published
  const made = [];
  const current = new Map();
  // every take, refused or kept, by batch, path and key
  const takes = new Map();
  for (const l of lines) {
    const groups = [
      all,
      (byPath[l.path] ??= blank()),
      (byItem[l.item] ??= blank()),
    ];
    for (const g of groups) {
      // a re-cut alone is not a run: nothing was voiced
      if (l.returned || !(l.recut || l.refusedAgain)) g.runs++;
      g.clips += l.returned;
      g.saved += l.saved;
      g.refused += l.refused.length;
      g.spentSec += l.audioSec;
      g.refusedSec += l.refusedSec;
      g.thrownUsd += l.refusedSec * rate(l);
      g.spentUsd += l.usd;
      if (l.estimate) g.estimates++;
    }
    // a replaced clip was paid for by the run that made it: it counts
    // against that run's item (and the path, the same as this run's)
    const replace = (was, sec) => {
      const owner = was?.item ?? "before the ledger";
      const charged = [all, byPath[l.path], (byItem[owner] ??= blank())];
      const lost = sec * (was?.rate ?? rate(l));
      for (const g of charged) {
        g.replaced++;
        g.replacedSec += sec;
        g.thrownUsd += lost;
      }
      // kept on the take, so a re-cut that publishes it again can undo it
      if (was) Object.assign(was, { sec, charged, lost });
    };
    for (const r of l.replaced)
      replace(current.get(`${l.path}|${r.key}`), r.sec);
    // each take is its batch's: a re-cut finds the one its batch paid for
    const batch = l.batches?.[0] ?? l.source;
    const take = (key) => `${batch}|${l.path}|${key}`;
    for (const [key, [sec, hash, wasSec]] of Object.entries(l.recut ?? {})) {
      const t = takes.get(take(key));
      if (!t) continue;
      if (t.charged) {
        // replaced before, published again: no longer thrown away
        for (const g of t.charged) {
          g.replaced--;
          g.replacedSec -= t.sec;
          g.thrownUsd -= t.lost;
        }
        t.charged = null;
      }
      if (t.refused) {
        // refused or never shaped the first time, kept now
        t.refused = false;
        for (const g of t.groups) {
          g.refused--;
          g.refusedSec -= t.sec;
          g.thrownUsd -= t.sec * t.rate;
          g.saved++;
        }
        made.push(t);
      }
      t.sec = live(l.path, key, hash) ?? sec;
      // saved over another take: that one is thrown away
      const pub = current.get(`${l.path}|${key}`);
      if (pub && pub !== t) replace(pub, wasSec ?? pub.sec);
      current.set(`${l.path}|${key}`, t);
    }
    for (const r of l.refused)
      takes.set(take(r.key), {
        item: l.item,
        groups,
        sec: r.sec ?? 0,
        rate: rate(l),
        refused: true,
      });
    for (const [key, [sec, hash]] of Object.entries(l.kept ?? {})) {
      const clip = {
        item: l.item,
        groups,
        sec: live(l.path, key, hash) ?? sec,
        rate: rate(l),
        refused: false,
      };
      takes.set(take(key), clip);
      made.push(clip);
      current.set(`${l.path}|${key}`, clip);
    }
  }
  for (const c of made) for (const g of c.groups) g.madeSec += c.sec;
  /** @param {ReturnType<typeof blank>} group */
  const finish = (group) => {
    const { madeSec, ...g } = group;
    const thrownSec = g.refusedSec + g.replacedSec;
    const keptSec = madeSec - g.replacedSec;
    return {
      ...g,
      spentSec: round(g.spentSec, 1),
      refusedSec: round(g.refusedSec, 1),
      replacedSec: round(g.replacedSec, 1),
      trimmedSec: round(g.spentSec - g.refusedSec - madeSec, 1),
      spentUsd: round(g.spentUsd, 2),
      thrownSec: round(thrownSec, 1),
      thrownUsd: round(g.thrownUsd, 2),
      keptSec: round(keptSec, 1),
      keptShare: g.spentSec ? round(keptSec / g.spentSec, 3) : 0,
    };
  };
  const map = (o) =>
    Object.fromEntries(Object.entries(o).map(([k, g]) => [k, finish(g)]));
  return { all: finish(all), byPath: map(byPath), byItem: map(byItem) };
}

/**
 * A clip's length as published now, from its manifest, or null when the
 * clip with that hash is gone. The names (`_names`) have no hash.
 */
export function liveSec(pathId, key, hash) {
  const file =
    pathId === "_names"
      ? "data/names/voiced.json"
      : `data/audio/narration/${pathId}.json`;
  if (!existsSync(file)) return null;
  const m = (manifests[file] ??= JSON.parse(readFileSync(file, "utf8")));
  const c = m[key];
  if (!c) return null;
  if (pathId === "_names") return (c.end - c.start) / 1000;
  return c.hash === hash ? c.ms / 1000 : null;
}
const manifests = {};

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
    voiced.push({ key, keptSec: now.ms / 1000, hash: now.hash });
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

/**
 * The commit the ledger began with: every voicing after it writes its own
 * line, so the backfill reads only the history up to it.
 */
export const LEDGER_FROM = "9a92ca6ea";

/** A line for each voicing before the ledger, from git history, oldest first. */
export function backfillLines() {
  const out = [];
  const log = git([
    "log",
    "--reverse",
    "--format=%H%x09%aI%x09%s",
    LEDGER_FROM,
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

/**
 * The ledger with its estimated lines rebuilt (the history before
 * LEDGER_FROM, so never a run that wrote its own line) and its real ones kept.
 */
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
    `Updated ${new Date().toISOString().slice(0, 10)} from ${LEDGER} (${a.runs} runs, ${a.estimates} of them estimated from git history).`,
    "",
    `**Spent ${money(a.spentUsd)}** on ${min(a.spentSec)} of audio. Kept ${min(a.keptSec)} (${pct(a.keptShare)}); thrown away ${min(a.thrownSec)} (${money(a.thrownUsd)}): ${a.refused} clips refused (too long, or never shaped: ${min(a.refusedSec)}) and ${a.replaced} replaced by a later voicing (${min(a.replacedSec)}); trimmed off kept clips (the spoken lead, silences, the static) ${min(a.trimmedSec)}.`,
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
  const text = section(lines, totals(lines, liveSec));
  console.log(text);
  if (existsSync(path.dirname(REPORT))) {
    writeReport(text);
    console.log(`\n${REPORT}`);
  }
}
