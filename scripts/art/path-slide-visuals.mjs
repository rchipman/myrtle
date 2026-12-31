#!/usr/bin/env node
/**
 * Count a Path's slides that show no visual, by kind (path-slide-visuals-count,
 * Rob 2026-12-21: "a visual for every slide except the verse slides - for now
 * lets just get the counts and types").
 *
 * Opens each stop of the path (road, then side stops) on a running server in
 * headless Chromium and walks its steps as the page lays them out: a step with
 * a card deck is one slide per card (as the parts list counts them), any other
 * step is one slide. A slide shows a visual when it holds a picture (img), a
 * map (canvas or an svg drawn as one) or a scene, and that is not a stand-in
 * (`data-standin`, as check:standins counts them). The step's lead (the stop's
 * sketch above Where we are) counts for its first slide. Writes JSON for the
 * report.
 *
 *   node scripts/art/path-slide-visuals.mjs --base http://127.0.0.1:3000 \
 *     [--path whole-story] [--stops id,id] [--json out.json]
 *
 * Three stops are read at a time; --stops reads only those named.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

const ROOT = join(import.meta.dirname, "../..");
const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i < 0 ? d : args[i + 1];
};
const base = opt("--base", "http://127.0.0.1:3000").replace(/\/$/, "");
const pathId = opt("--path", "whole-story");
const out = opt("--json");
const only = opt("--stops")?.split(",");

const path = JSON.parse(
  readFileSync(join(ROOT, `content/paths/${pathId}.json`), "utf8"),
);
const stops = [
  ...path.sessions.map((s) => ({ id: s.id, side: false })),
  ...(path.sideStops ?? []).map((s) => ({ id: s.id, side: true })),
].filter((s) => !only || only.includes(s.id));
const unknown = only?.filter((id) => !stops.some((s) => s.id === id)) ?? [];
if (unknown.length) {
  console.error(`No such stop on ${pathId}: ${unknown.join(", ")}`);
  process.exit(1);
}

const browser = await chromium.launch();
const result = new Array(stops.length);
async function readStop(page, stop, at) {
  await page.goto(`${base}/path/${stop.id}`, { waitUntil: "networkidle" });
  await page.waitForSelector("section[data-step]");
  const slides = await page.evaluate(() => {
    const REF = /^(?:[1-3] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)? \d+(?::\d+)?/;
    /** A picture, map or scene in el that is not a stand-in. */
    const visuals = (el, skip) =>
      [...el.querySelectorAll("img, canvas, svg[role='img'], [data-scene]")]
        .filter((v) => !v.closest("[data-standin]"))
        .filter((v) => !skip || !skip.contains(v))
        .filter(
          (v) =>
            !v.closest(
              "[aria-roledescription='card deck'] .idea-deck-controls",
            ),
        )
        .map((v) =>
          v.tagName === "IMG"
            ? `img ${v.getAttribute("src")?.split("?")[0]}`
            : v.tagName.toLowerCase(),
        );
    const standins = (el) =>
      [...el.querySelectorAll("[data-standin]")].map(
        (s) =>
          `${s.dataset.standin}${s.dataset.standinFor ? ` (${s.dataset.standinFor})` : ""}`,
      );
    const rows = [];
    // the opening slide's sketch sits above its section, in the deck's frame
    const lead = [...document.images].filter(
      (v) =>
        decodeURIComponent(v.src).includes("/art/paths/sketch/") &&
        !v.closest("section[data-step], .idea-backdrop") &&
        v.getClientRects().length,
    );
    const opening = () =>
      rows.length ? [] : lead.map((v) => `img ${v.src.split("&")[0]}`);
    for (const sec of document.querySelectorAll("section[data-step]")) {
      const step = sec.id;
      const title = sec.querySelector("h2")?.textContent?.trim() ?? "";
      const deck = sec.querySelector("[aria-roledescription='card deck']");
      if (!deck) {
        rows.push({
          step,
          title,
          slide: title,
          n: 0,
          visuals: [...opening(), ...visuals(sec)],
          standins: standins(sec),
        });
        continue;
      }
      const cards = [
        ...deck.querySelectorAll("[role='group'][data-slide-name]"),
      ];
      cards.forEach((c, n) => {
        // the step's own parts outside the deck (its lead) go with its first card
        const outside = n === 0 ? [...opening(), ...visuals(sec, deck)] : [];
        rows.push({
          step,
          title,
          slide: c.dataset.slideName ?? "",
          n,
          reading: n > 0 && REF.test(c.dataset.slideName ?? ""),
          visuals: [...outside, ...visuals(c)],
          standins: standins(c),
        });
      });
    }
    return rows;
  });
  result[at] = { stop: stop.id, side: stop.side, slides };
  console.log(
    `${stop.id}: ${slides.length} slides, ${slides.filter((s) => !s.visuals.length).length} without`,
  );
}
const queue = stops.map((stop, at) => ({ stop, at }));
await Promise.all(
  Array.from({ length: Math.min(3, queue.length) }, async () => {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 900 },
    });
    for (let next = queue.shift(); next; next = queue.shift())
      await readStop(page, next.stop, next.at);
  }),
);
await browser.close();
if (out) writeFileSync(out, JSON.stringify(result, null, 2));
