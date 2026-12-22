#!/usr/bin/env node
/**
 * List every picture on a Path's slides with what the slide says (slide-art-fit,
 * Rob 2026-12-22: "describe the painting and HOW IT RELATES TO THE SLIDE - if it
 * doesnt relate, we should get a different painting").
 *
 * Walks each stop the way path-slide-visuals.mjs does (a deck step is one slide
 * per card, any other step one slide) and, for each picture on a slide (an img,
 * not a stand-in, a control or a chip's thumbnail), writes its file,
 * alt text and credit beside the slide's own words. The fit review reads this.
 *
 *   node scripts/art/path-slide-pictures.mjs --base http://127.0.0.1:3000 \
 *     [--path whole-story] --json out.json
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
if (!out) throw new Error("--json <file> is required");

const path = JSON.parse(
  readFileSync(join(ROOT, `content/paths/${pathId}.json`), "utf8"),
);
const stops = [...path.sessions, ...(path.sideStops ?? [])].map((s) => s.id);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const result = [];
for (const stop of stops) {
  await page.goto(`${base}/path/${stop}`, { waitUntil: "networkidle" });
  await page.waitForSelector("section[data-step]");
  const rows = await page.evaluate(() => {
    const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();
    /** The real pictures in el: no stand-ins, chips or icons. */
    const pictures = (el, skip) =>
      [...el.querySelectorAll("img")]
        .filter((v) => !v.closest("[data-standin]"))
        .filter((v) => !skip || !skip.contains(v))
        // a chip's thumbnail (a name's hover card) and controls are not slide pictures
        .filter(
          (v) =>
            !v.closest(
              ".idea-deck-controls, button, [data-hover-card], [role='dialog']",
            ),
        )
        .map((v) => {
          const fig = v.closest("figure");
          // an artwork with a nudity swap carries both credits, each in the
          // branch its picture sits in
          const branch = v.closest("[data-art-nude], [data-art-swap]");
          const which = branch?.hasAttribute("data-art-swap")
            ? "[data-art-swap]"
            : "[data-art-nude]";
          const caption =
            fig?.querySelector(`figcaption ${which}`) ??
            fig?.querySelector("figcaption");
          // a resized picture is /_next/image?url=<file>; the file is what we name
          const u = new URL(v.getAttribute("src") ?? "", location.href);
          const file =
            u.pathname === "/_next/image" ? u.searchParams.get("url") : u.href;
          return {
            src: new URL(file ?? "", location.href).pathname,
            alt: v.getAttribute("alt") ?? "",
            credit: clean(caption?.textContent),
          };
        });
    const out = [];
    for (const sec of document.querySelectorAll("section[data-step]")) {
      const title = clean(sec.querySelector("h2")?.textContent);
      const deck = sec.querySelector("[aria-roledescription='card deck']");
      if (!deck) {
        for (const p of pictures(sec))
          out.push({
            step: sec.id,
            slide: title,
            text: clean(sec.innerText).slice(0, 900),
            ...p,
          });
        continue;
      }
      [...deck.querySelectorAll("[role='group'][data-slide-name]")].forEach(
        (c, n) => {
          const pics = [
            ...(n === 0 ? pictures(sec, deck) : []),
            ...pictures(c),
          ];
          for (const p of pics)
            out.push({
              step: sec.id,
              slide: clean(c.dataset.slideName) || title,
              card: n,
              text: clean(c.innerText || c.textContent).slice(0, 900),
              ...p,
            });
        },
      );
    }
    return out;
  });
  // the opening's lead (the stop's sketch, or its openly licensed picture
  // with AI art off) sits above the steps, outside them: taken from the path
  const session = [...path.sessions, ...(path.sideStops ?? [])].find(
    (x) => x.id === stop,
  );
  for (const art of [session.sketch, session.picture])
    if (art?.src)
      result.push({
        stop,
        step: "where",
        slide: "Where we are",
        text: session.recap,
        src: art.src,
        alt: art.alt ?? "",
        credit: [art.title, art.credit].filter(Boolean).join(". "),
      });
  for (const r of rows) result.push({ stop, ...r });
  console.log(`${stop}: ${rows.length} pictures`);
}
await browser.close();
writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
console.log(`${result.length} pictures`);
