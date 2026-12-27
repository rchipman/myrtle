import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { usdPerSec } from "../gemini/prices.mjs";
import {
  LEDGER,
  NOT_PROCESSED,
  appendSent,
  manifestDiff,
  readLedger,
  readSent,
  replacedWhy,
  runLine,
  totals,
  waiting,
  writeReport,
} from "./voicing-ledger.mjs";

const MODEL = "gemini-3.8-flash-tts";
const run = (item: string, over: Record<string, unknown>) =>
  runLine({
    date: "2026-12-21T00:00:00Z",
    item,
    path: "p",
    model: MODEL,
    voice: "v",
    batches: [],
    asked: 0,
    clips: [],
    source: "test",
    ...over,
  });

describe("voicing ledger", () => {
  it("records what a run kept, refused and paid for", () => {
    const l = run("a", {
      asked: 3,
      clips: [
        { key: "s/one", sec: 10, keptSec: 9, refused: null },
        { key: "s/two", sec: 30, keptSec: null, refused: "too long" },
        { key: "s/three", sec: 0, keptSec: null, noAudio: true },
      ],
    });
    expect(l).toMatchObject({
      returned: 2,
      saved: 1,
      kept: { "s/one": [9, null] },
      refused: [{ key: "s/two", why: "too long" }],
      noAudio: ["s/three"],
      audioSec: 40,
      keptSec: 9,
      refusedSec: 30,
    });
    expect(l.usd).toBeCloseTo(40 * usdPerSec(l.date, MODEL), 6);
    expect(l.usd).toBeCloseTo(0.0045, 6);
  });

  it("prices a run at its own day, and what it lost at the price it was made at", () => {
    const clips = [{ key: "x", sec: 100, keptSec: 100 }];
    const old = run("a", { clips });
    const now = run("b", {
      date: "2027-01-04T00:00:00Z",
      clips,
      replaced: [{ key: "x", sec: 100, why: "rewrite" }],
    });
    expect([old.usd, now.usd]).toEqual([0.0113, 0.0225]);
    // done in December, fetched in January
    const late = { date: now.date, pricedAt: "2026-12-31T20:00:00Z", clips };
    expect(run("c", late).usd).toBe(0.0113);
    expect(totals([old, now]).byItem.a.thrownUsd).toBe(0.01);
    expect(totals([now, old]).all.spentUsd).toBe(0.03);
  });

  it("charges a replaced clip to the item that made it", () => {
    const first = run("a", {
      clips: [
        { key: "x", sec: 11, keptSec: 10 },
        { key: "y", sec: 11, keptSec: 10 },
      ],
    });
    const second = run("b", {
      clips: [{ key: "x", sec: 11, keptSec: 10 }],
      replaced: [{ key: "x", sec: 10, why: "rewrite" }],
    });
    const t = totals([first, second]);
    expect(t.byItem.a).toMatchObject({ replaced: 1, replacedSec: 10 });
    expect(t.byItem.a.keptSec).toBe(10);
    expect(t.byItem.b).toMatchObject({ replaced: 0, keptSec: 10 });
    // overall: 33 s paid for, 3 trimmed, 10 thrown, 20 kept
    expect(t.all).toMatchObject({
      spentSec: 33,
      trimmedSec: 3,
      thrownSec: 10,
      keptSec: 20,
    });
    expect(t.all.keptShare).toBeCloseTo(20 / 33, 3);
  });

  it("counts a live clip at its published length, after its lead is cut", () => {
    const first = run("a", {
      clips: [
        { key: "x", sec: 12, keptSec: 11, hash: "h1" },
        { key: "y", sec: 12, keptSec: 11, hash: "h2" },
      ],
    });
    // x was aligned to 10 s, then replaced; y is live at 10 s
    const second = run("b", {
      clips: [{ key: "x", sec: 12, keptSec: 11, hash: "h3" }],
      replaced: [{ key: "x", sec: 10, why: "rewrite" }],
    });
    const live = (_p: string, _k: string, h: string | null) =>
      h === "h2" || h === "h3" ? 10 : null;
    const t = totals([first, second], live);
    expect(t.byItem.a).toMatchObject({ keptSec: 10, replacedSec: 10 });
    expect(t.byItem.a.trimmedSec).toBe(4);
    expect(t.all).toMatchObject({ spentSec: 36, keptSec: 20, trimmedSec: 6 });
  });

  it("takes a clip back from refused when its batch is re-cut", () => {
    const first = run("a", {
      batches: ["batches/1"],
      clips: [
        { key: "x", sec: 12, keptSec: 11, hash: "h1" },
        { key: "y", sec: 12, keptSec: null, refused: "not processed" },
      ],
    });
    const again = run("b", {
      batches: ["batches/1"],
      recut: [
        { key: "y", keptSec: 11, hash: "h2" },
        { key: "x", keptSec: 10, hash: "h1" },
      ],
    });
    expect(again.usd).toBe(0);
    const t = totals([first, again]);
    // charged to a, which paid for both; b voiced nothing
    expect(t.byItem.a).toMatchObject({
      runs: 1,
      saved: 2,
      refused: 0,
      keptSec: 21,
      trimmedSec: 3,
    });
    expect(t.byItem.b).toMatchObject({ runs: 0, spentSec: 0, keptSec: 0 });
    expect(t.all).toMatchObject({ refusedSec: 0, keptSec: 21, replaced: 0 });
  });

  it("a re-cut that displaces another batch's take throws that take away", () => {
    const a = run("a", {
      batches: ["batches/A"],
      clips: [{ key: "x", sec: 12, keptSec: 10, hash: "h1" }],
    });
    // B skipped x (--only) the first time, then saved it on a re-fetch
    const b = run("b", {
      batches: ["batches/B"],
      clips: [{ key: "x", sec: 12, keptSec: null, refused: "not processed" }],
    });
    const again = run("b", {
      batches: ["batches/B"],
      recut: [{ key: "x", keptSec: 10, hash: "h2" }],
    });
    const t = totals([a, b, again]);
    expect(t.byItem.a).toMatchObject({ replaced: 1, keptSec: 0 });
    expect(t.byItem.b).toMatchObject({ refused: 0, keptSec: 10, runs: 1 });
    expect(t.all).toMatchObject({ runs: 2, keptSec: 10, thrownSec: 10 });
  });

  it("a re-cut that publishes a replaced take again undoes its charge", () => {
    const a = run("a", {
      batches: ["batches/A"],
      clips: [{ key: "x", sec: 12, keptSec: 10, hash: "h1" }],
    });
    const b = run("b", {
      batches: ["batches/B"],
      clips: [{ key: "x", sec: 12, keptSec: 10, hash: "h2" }],
      replaced: [{ key: "x", sec: 10, why: "rewrite" }],
    });
    const againA = run("a", {
      batches: ["batches/A"],
      recut: [{ key: "x", keptSec: 10, hash: "h1", wasSec: 9 }],
    });
    const t = totals([a, b, againA]);
    expect(t.byItem.a).toMatchObject({ replaced: 0, keptSec: 10 });
    expect(t.byItem.b).toMatchObject({ replaced: 1, replacedSec: 9 });
    expect(t.all).toMatchObject({ replaced: 1, keptSec: 10 });
  });

  it("finds voicings in a manifest change: new or re-hashed, not re-cut", () => {
    const before = {
      a: { hash: "1", ms: 1000, text: "A" },
      b: { hash: "2", ms: 2000, text: "B" },
      c: { hash: "3", ms: 3000, text: "C" },
    };
    const after = {
      a: { hash: "1", ms: 900, text: "A" }, // tail cut: no voicing
      b: { hash: "9", ms: 2100, text: "B" }, // same words voiced again
      c: { hash: "8", ms: 3100, text: "C, new" }, // a rewrite
      d: { hash: "4", ms: 4000, text: "D" }, // new
    };
    const d = manifestDiff(before, after);
    expect(d.voiced.map((v) => v.key)).toEqual(["b", "c", "d"]);
    expect(d.replaced).toEqual([
      { key: "b", sec: 2, why: "re-voiced, same words" },
      { key: "c", sec: 3, why: "rewrite" },
    ]);
    expect(replacedWhy("A", "A", "a name")).toBe("a name");
  });

  it("keeps the report's other words when it writes its section", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "ledger-"));
    const f = path.join(dir, "r.md");
    writeFileSync(f, "# Mine\n\nRob's notes.\n");
    writeReport("first", f);
    writeReport("second", f);
    const text = readFileSync(f, "utf8");
    expect(text).toContain("Rob's notes.");
    expect(text).toContain("second");
    expect(text).not.toContain("first");
    rmSync(dir, { recursive: true, force: true });
  });

  it("the ledger in git adds up", () => {
    const lines = readLedger(LEDGER);
    expect(lines.length).toBeGreaterThan(0);
    const t = totals(lines);
    const spent = lines.reduce((a, l) => a + l.usd, 0);
    expect(t.all.spentUsd).toBeCloseTo(spent, 1);
    // saved by its run, or refused there and saved by a re-cut of its batch
    const refused = new Set(
      lines.flatMap((l) =>
        l.refused.map((r: { key: string }) => `${l.batches?.[0]} ${r.key}`),
      ),
    );
    const recovered = new Set(
      lines.flatMap((l) =>
        Object.keys(l.recut ?? {})
          .map((k) => `${l.batches?.[0]} ${k}`)
          .filter((k) => refused.has(k)),
      ),
    );
    expect(t.all.saved).toBe(
      lines.reduce((a, l) => a + l.saved, 0) + recovered.size,
    );
    for (const l of lines) expect(Object.keys(l.kept).length).toBe(l.saved);
  });

  it("holds back a line in a batch sent and not fetched yet", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "sent-"));
    const f = path.join(dir, "sent.jsonl");
    appendSent({ path: "p", batch: "batches/1", lines: { a: "h1" } }, f);
    appendSent(
      { path: "p", batch: "batches/2", lines: { b: "h2", c: "h3", d: "h5" } },
      f,
    );
    appendSent({ path: "p", batch: "batches/3", lines: { c: "h3" } }, f);
    appendSent({ path: "q", batch: "batches/4", lines: { d: "h4" } }, f);
    // 2's b was kept and its c refused, its d never got to; Gemini failed 3
    appendSent({ batch: "batches/3", failed: "JOB_STATE_FAILED" }, f);
    const ledger = [
      run("x", {
        batches: ["batches/2"],
        clips: [
          { key: "b", sec: 2, keptSec: 2, refused: null, hash: "h2" },
          { key: "c", sec: 9, keptSec: null, refused: "too long" },
          { key: "d", sec: 2, keptSec: null, refused: "not processed" },
        ],
      }),
    ];
    // by its words too: an edited line has another hash and may be sent
    expect([...waiting("p", readSent(f), ledger)]).toEqual(["a h1", "d h5"]);
    rmSync(dir, { recursive: true, force: true });
  });

  it("lets go of a line a second fetch of its batch refused, at no cost", () => {
    const sent = [
      { path: "p", batch: "batches/1", lines: { a: "h1", b: "h2" } },
    ];
    const first = run("i", {
      batches: ["batches/1"],
      asked: 2,
      clips: [
        { key: "a", sec: 10, keptSec: null, refused: NOT_PROCESSED },
        { key: "b", sec: 10, keptSec: null, refused: NOT_PROCESSED },
      ],
    });
    const again = run("i", {
      batches: ["batches/1"],
      refusedAgain: [{ key: "a", why: "too long" }],
    });
    expect([...waiting("p", sent, [first])]).toEqual(["a h1", "b h2"]);
    expect([...waiting("p", sent, [first, again])]).toEqual(["b h2"]);
    expect(totals([first, again]).all).toEqual(totals([first]).all);
  });
});
