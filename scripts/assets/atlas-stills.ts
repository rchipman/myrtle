/**
 * Stills of the era maps, made from our own map (Rob, 2026-12-13: "use the
 * static map image wherever there is an embedded map on a page until opened
 * to full screen"). Each era's front door, and each book page that shows its
 * era's map because it has no trail. The page shows the still and loads the
 * live map only in full screen.
 *
 * Needs the dev server on :3000. Usage:
 *   npm run art:atlas-stills -- eras [judges …]   every era, or those named
 *   npm run art:atlas-stills -- books [ruth …]    every book without a trail, or those named
 * Writes public/maps/{eras,books}/{id}-{parchment,ink}.webp.
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const [kind, ...named] = process.argv.slice(2);
if (kind !== "eras" && kind !== "books")
  throw new Error("First say eras or books, e.g. eras judges");
const OUT = join(process.cwd(), "public/maps", kind);
mkdirSync(OUT, { recursive: true });

const ids = named.length
  ? named
  : kind === "eras"
    ? (await import("../../src/lib/story")).ERAS.map(
        (e: { id: string }) => e.id,
      )
    : readdirSync(join(process.cwd(), "content/books")).filter(
        (b) =>
          !existsSync(
            join(process.cwd(), "public/maps/trails", `${b}-parchment.webp`),
          ),
      );

const url = (id: string) => (kind === "eras" ? `/eras/${id}` : `/read/${id}`);

const browser = await chromium.launch();
try {
  for (const theme of ["parchment", "ink"] as const) {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 2,
    });
    await ctx.addInitScript((t) => {
      localStorage.setItem("myrtle-theme", t);
    }, theme);
    const page = await ctx.newPage();
    for (const id of ids) {
      await page.goto(`${BASE}${url(id)}?atlas-still`, { waitUntil: "load" });
      await page.evaluate((t) => {
        document.documentElement.dataset.theme = t;
      }, theme);
      await page.addStyleTag({
        content:
          "nextjs-portal{display:none!important}[data-era-atlas] .maplibregl-ctrl{display:none!important}",
      });
      const box = page.locator("[data-era-atlas]");
      // the page may show the still until it hydrates
      const found = await box
        .waitFor({ timeout: 15000 })
        .then(() => true)
        .catch(() => false);
      if (!found) {
        console.log("no era map on", url(id));
        continue;
      }
      await box.scrollIntoViewIfNeeded();
      await box.locator(".maplibregl-canvas").waitFor();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(3000);
      const png = await box.screenshot();
      const file = join(OUT, `${id}-${theme}.webp`);
      await sharp(png).resize(1920).webp({ quality: 80 }).toFile(file);
      console.log("wrote", file);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
