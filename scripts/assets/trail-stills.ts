/**
 * Stills of each book's trail, made from our own map (Rob, 2026-12-13: "like
 * Google's static map images, but with our own map"). The book page shows the
 * still and loads the live map only in full screen.
 *
 * Needs the dev server on :3000. Usage: npm run art:trail-stills -- genesis [exodus …]
 * Writes public/maps/trails/{book}-{parchment,ink}.webp.
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = join(process.cwd(), "public/maps/trails");
const books = process.argv.slice(2);
if (!books.length) throw new Error("Name at least one book, e.g. genesis");

const browser = await chromium.launch();
try {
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
      console.log("wrote", file);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
