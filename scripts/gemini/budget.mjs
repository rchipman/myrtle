#!/usr/bin/env node
// Myrtle's budget for paid Gemini work, and the one door every paid request
// goes through (generation-budget-guard; Rob, 2026-12-27: at most about $50
// more, pictures and voice together). No other script may call Gemini's
// generateContent: scripts/gemini/budget.test.ts fails on one that does.
//
//   npm run gemini:budget        what is spent, on what, and what is left
//
// A script opens a run with its estimate, and each request is sent with
// run.post(). A run that would pass the limit is refused before any request,
// unless it is given --rob-ok "<his words>", which is kept in the record.
//
// Every request is written to <data root>/gemini-spend.jsonl (art-root.mjs)
// before it goes, so all checkouts see one total and one that was never
// fetched still counts, at its estimate. When it is fetched its real cost
// takes the estimate's place. The ledgers in git are read too, for a run this
// Mac's record doesn't hold.
import { randomUUID } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { artRoot } from "../art/art-root.mjs";
import { PICTURES } from "../art/picture-ledger.mjs";
import { LEDGER, SENT, readLedger } from "../audio/voicing-ledger.mjs";
import { priceOf } from "./prices.mjs";

/** The limit, and the first day (UTC) that counts. Only Rob changes these. */
export const BUDGET = { usd: 50, from: "2026-12-27" };

const API = "https://generativelanguage.googleapis.com/v1beta";
const METHOD = { batch: "batchGenerateContent", standard: "generateContent" };

/** This Mac's record of every paid request, one for all checkouts. */
export const spendFile = () => path.join(artRoot(), "gemini-spend.jsonl");
const lockFile = () => path.join(artRoot(), "gemini-run.lock");

const note = (line) => {
  mkdirSync(artRoot(), { recursive: true });
  appendFileSync(spendFile(), JSON.stringify(line) + "\n");
};

/**
 * What a request really cost, once it is fetched. `ref` is its batch name,
 * or the id run.post gave it. A second fetch changes nothing.
 * @param {string} ref
 * @param {number} usd
 */
export const settle = (ref, usd) =>
  note({ date: new Date().toISOString(), ref, paid: usd });

/** Every record the total is made from. Fails rather than count nothing. */
function records() {
  if (!existsSync(LEDGER))
    throw new Error(
      `${LEDGER} not found: run this from the top of the Myrtle checkout`,
    );
  return {
    spend: readLedger(spendFile()),
    sent: readLedger(SENT),
    ledgers: [...readLedger(LEDGER), ...readLedger(PICTURES)],
  };
}

/**
 * What the budget has paid for: `spent` is what was fetched, `waiting` the
 * estimates of what was sent and not fetched. `spend` is this Mac's record,
 * `sent` voicing-sent.jsonl, `ledgers` the voicing and picture ledgers.
 * @param {{ spend?: any[], sent?: any[], ledgers?: any[] }} from
 * @param {{ usd: number, from: string }} [budget]
 */
export function tally(
  { spend = [], sent = [], ledgers = [] } = records(),
  budget = BUDGET,
) {
  const runs = [];
  const byRef = new Map();
  const add = (run, ...refs) => {
    runs.push(run);
    for (const r of refs) byRef.set(r, run);
  };
  for (const l of spend) {
    if (l.id) add({ ...l, settled: false }, l.id);
    const run = byRef.get(l.ref);
    if (!run) continue;
    if (l.batch) byRef.set(l.batch, run);
    // the first price it was settled at holds
    if (l.paid != null && !run.settled)
      Object.assign(run, { usd: l.paid, settled: true });
  }
  // one cancelled or expired may have been paid for in part: it counts
  const failed = new Set(
    sent.filter((l) => /FAILED/.test(l.failed ?? "")).map((l) => l.batch),
  );
  for (const l of sent)
    if (l.lines && !failed.has(l.batch) && !byRef.has(l.batch))
      add(
        { date: l.date, kind: "voice", usd: l.usd ?? 0, settled: false },
        l.batch,
      );
  for (const l of ledgers) {
    if (!l.usd) continue;
    const refs = l.batches ?? [];
    const known = refs.map((r) => byRef.get(r)).filter(Boolean);
    if (!known.length)
      add(
        {
          date: l.date,
          kind: l.kind ?? "voice",
          what: l.item,
          usd: l.usd,
          settled: true,
        },
        ...refs,
      );
    // fetched, but its price never reached this Mac's record
    else if (known.length === 1 && !known[0].settled)
      Object.assign(known[0], { usd: l.usd, settled: true });
  }
  const counted = runs.filter((r) => r.date.slice(0, 10) >= budget.from);
  const sum = (rs) => rs.reduce((a, r) => a + r.usd, 0);
  const spent = sum(counted.filter((r) => r.settled));
  const waiting = sum(counted.filter((r) => !r.settled));
  return {
    spent,
    waiting,
    left: budget.usd - spent - waiting,
    voice: sum(counted.filter((r) => r.kind === "voice")),
    pictures: sum(counted.filter((r) => r.kind === "picture")),
  };
}

const money = (n) => `${n < 0 ? "-" : ""}$${Math.abs(n).toFixed(2)}`;

/** The total in one line, with a run's estimate when there is one. */
export const summary = (t, usd = null, budget = BUDGET) =>
  `Gemini budget ${money(budget.usd)} from ${budget.from}: spent ${money(t.spent)}, sent and not fetched about ${money(t.waiting)}, ` +
  (usd == null
    ? `left ${money(t.left)}`
    : `this run about ${money(usd)}, left after it ${money(t.left - usd)}`);

/**
 * Takes `--rob-ok "<his words>"` out of a script's arguments.
 * @param {string[]} args
 * @returns {[string | null, string[]]}
 */
export function takeOk(args) {
  const at = args.indexOf("--rob-ok");
  if (at < 0) return [null, args];
  const ok = args[at + 1]?.trim();
  if (!ok || ok.startsWith("--"))
    throw new Error("--rob-ok needs Rob's own words and the day he said them");
  return [ok, args.filter((_, i) => i !== at && i !== at + 1)];
}

/**
 * Opens a paid run: prints what is spent, this run's estimate and what is
 * left, and throws when the run would pass the limit and `ok` doesn't name
 * Rob's OK. One run at a time on this Mac, or two could each fit alone and
 * pass the limit together. close() it when the last request is sent.
 *
 * @param {{ kind: "voice" | "picture", what: string, model: string,
 *   service: "batch" | "standard", usd: number, ok?: string | null,
 *   log?: (line: string) => void }} run
 */
export function openRun({
  kind,
  what,
  model,
  service,
  usd,
  ok = null,
  log = console.log,
}) {
  // refuses a model or a day with no price
  priceOf(model, service);
  if (!Number.isFinite(usd) || usd <= 0)
    throw new Error(`${what}: a paid run needs an estimate, not ${usd}`);
  mkdirSync(artRoot(), { recursive: true });
  const lock = lockFile();
  try {
    writeFileSync(lock, String(process.pid), { flag: "wx" });
  } catch (e) {
    if (e.code !== "EEXIST") throw e;
    throw new Error(
      `another paid Gemini run is sending, or one crashed. If process ${readFileSync(lock, "utf8")} is gone, delete ${lock} and run this again`,
    );
  }
  const close = () => {
    process.off("exit", close);
    rmSync(lock, { force: true });
  };
  process.on("exit", close);
  try {
    const t = tally();
    log(summary(t, usd));
    if (usd > t.left) {
      if (!ok)
        throw new Error(
          `Refused, nothing sent: this run would pass Myrtle's ${money(BUDGET.usd)} Gemini budget. Only Rob can allow it: --rob-ok "<his words, the day>"`,
        );
      log(`Over the budget on Rob's OK: ${ok}`);
    }
  } catch (e) {
    close();
    throw e;
  }

  let unsent = usd;
  return {
    close,
    /**
     * Sends one paid request, written down first. Its `ref` (the batch's
     * name, or an id for one answered at once) is what settle() takes.
     * @param {{ body: unknown, usd: number }} request
     * @returns {Promise<{ ref: string, json: any }>}
     */
    async post({ body, usd: cost }) {
      // the check above was for the estimate it was given, no more
      if (!(cost > 0) || cost > unsent + 1e-6)
        throw new Error(
          `${what}: a request of ${money(cost)} is more than is left of the run's estimate, ${money(unsent)}`,
        );
      // an earlier request of this run may have cost more than its estimate
      const { left } = tally();
      if (cost > left && !ok)
        throw new Error(
          `Stopped: ${money(left)} is left of Myrtle's Gemini budget, and the next request is about ${money(cost)}`,
        );
      unsent -= cost;
      const id = randomUUID();
      const date = new Date().toISOString();
      note({
        id,
        date,
        kind,
        what,
        model,
        service,
        usd: cost,
        ...(ok && { ok }),
      });
      // no answer at all leaves it counted: Google may have taken it
      const res = await fetch(`${API}/models/${model}:${METHOD[service]}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        // refused outright, so not paid for; after a server or gateway error
        // Google may still have taken it, and it stays counted
        if (res.status < 500 && res.status !== 408) settle(id, 0);
        throw new Error(
          `HTTP ${res.status}: ${(await res.text()).slice(0, 600)}`,
        );
      }
      const json = await res.json();
      if (service !== "batch") return { ref: id, json };
      note({ date, ref: id, batch: json.name });
      return { ref: json.name, json };
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = tally();
  console.log(summary(t));
  console.log(`voice ${money(t.voice)}, pictures ${money(t.pictures)}`);
}
