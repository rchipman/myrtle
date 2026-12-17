/**
 * Stills of each book's trail, made from our own map (Rob, 2026-12-13: "like
 * Google's static map images, but with our own map"). The book page shows the
 * still and loads the live map only in full screen.
 *
 * Each still is kept with its trail's key (the placed stops, in order) in
 * public/maps/trails/keys.json. When a book's trail changes, its page stops
 * using the old still and shows the live map until the still is made again;
 * the dev server names the book.
 *
 * Needs the dev server on :3000 (or BASE_URL). Usage:
 *   npm run art:trail-stills -- genesis [exodus …]   those books
 *   npm run art:trail-stills -- --stale               every book whose still is missing or out of date
 * Writes public/maps/trails/{book}-{parchment,ink}.webp and keys.json.
 */
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = join(process.cwd(), "public/maps/trails");
const KEYS = join(OUT, "keys.json");
const args = process.argv.slice(2);
const stale = args.includes("--stale");
const keys: Record<string, string> = existsSync(KEYS)
  ? JSON.parse(readFileSync(KEYS, "utf8"))
  : {};

/** The page's trail key, or undefined when the book doesn't walk. */
const keyOn = (page: Page) =>
  page
    .locator("#map[data-trail-key]")
    .getAttribute("data-trail-key", { timeout: 2000 })
    .catch(() => null)
    .then((k) => k ?? undefined);

/** Each book's key and how many of its two stills are written this run. */
const made: Record<string, { key: string; n: number }> = {};

const browser = await chromium.launch();
try {
  let books = args.filter((a) => !a.startsWith("--"));
  if (stale) {
    // every book with a trail whose still is missing or made for other stops
    const page = await browser.newPage();
    books = [];
    for (const f of readdirSync(join(process.cwd(), "content/trails"))) {
      const book = f.replace(/\.json$/, "");
      await page.goto(`${BASE}/read/${book}`, {
        waitUntil: "domcontentloaded",
      });
      const key = await keyOn(page);
      if (key && keys[book] !== key) books.push(book);
    }
    await page.close();
    console.log(
      books.length ? `out of date: ${books.join(", ")}` : "all current",
    );
  }
  if (!books.length && !stale)
    throw new Error("Name at least one book, e.g. genesis, or --stale");

  for (const theme of ["parchment", "ink"] as const) {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 2,
    });
    await ctx.addInitScript((t) => {
      localStorage.setItem("myrtle-theme", t);
    }, theme);
    const page = await ctx.newPage();
    for (const book of books) {
      await page.goto(`${BASE}/read/${book}`, { waitUntil: "load" });
      // a dev server hydrates late: a click before it lands on nothing
      await page.waitForTimeout(4000);
      const key = await keyOn(page);
      if (!key) {
        console.log("no trail walked on", book);
        continue;
      }
      await page.evaluate((t) => {
        const r = document.documentElement;
        r.dataset.theme = t;
        r.dataset.trailStill = "";
      }, theme);
      await page.addStyleTag({
        content:
          "nextjs-portal{display:none!important}[data-trail-ui]{display:none!important}",
      });
      await page.getByRole("button", { name: /Walk the trail/ }).click();
      const map = page.locator('[role="dialog"] .maplibregl-canvas');
      await map.waitFor();
      // tiles, relief and borders settle
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(2500);
      const png = await page
        .locator('[role="dialog"] .maplibregl-map')
        .screenshot();
      const file = join(OUT, `${book}-${theme}.webp`);
      await sharp(png).resize(1920).webp({ quality: 80 }).toFile(file);
      made[book] = { key, n: (made[book]?.n ?? 0) + 1 };
      console.log("wrote", file);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  // a book counts as current only once both its stills are new
  for (const [book, { key, n }] of Object.entries(made))
    if (n === 2) keys[book] = key;
  const sorted = Object.fromEntries(
    Object.entries(keys).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(KEYS, JSON.stringify(sorted, null, 2) + "\n");
}
