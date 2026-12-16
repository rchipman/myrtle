/**
 * Stills of the era maps, made from our own map (Rob, 2026-12-13: "use the
 * static map image wherever there is an embedded map on a page until opened
 * to full screen"). Each era's front door, and each book page that shows its
 * era's map because it has no trail. The page shows the still and loads the
 * live map only in full screen.
 *
 * Each still is kept with its map's key (each place, its spot, pin size and
 * weight; placesKey) in public/maps/{eras,books}/keys.json, as the trail
 * stills are (era-book-still-keys). When a map's places or pin sizes change,
 * its page stops using the old still and shows the live map until the still
 * is made again; the dev server names it.
 *
 * Needs the dev server on :3000 (or BASE_URL). Usage:
 *   npm run art:atlas-stills -- eras [judges …]   every era, or those named
 *   npm run art:atlas-stills -- books [ruth …]    every book without a trail, or those named
 *   npm run art:atlas-stills -- eras --stale      only those missing or out of date (books too)
 * Writes public/maps/{eras,books}/{id}-{parchment,ink}.webp and keys.json.
 */
import { chromium, type Page } from "@playwright/test";
import sharp from "sharp";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const [kind, ...rest] = process.argv.slice(2);
if (kind !== "eras" && kind !== "books")
  throw new Error("First say eras or books, e.g. eras judges");
const stale = rest.includes("--stale");
const named = rest.filter((a) => !a.startsWith("--"));
const OUT = join(process.cwd(), "public/maps", kind);
mkdirSync(OUT, { recursive: true });
const KEYS = join(OUT, "keys.json");
const keys: Record<string, string> = existsSync(KEYS)
  ? JSON.parse(readFileSync(KEYS, "utf8"))
  : {};

const all = named.length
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

/** The page's map key, or undefined when it draws no era map. */
const keyOn = (page: Page) =>
  page
    .locator("#map[data-atlas-key]")
    .getAttribute("data-atlas-key", { timeout: 2000 })
    .catch(() => null)
    .then((k) => k ?? undefined);

/** Each map's key and how many of its two stills are written this run. */
const made: Record<string, { key: string; n: number }> = {};

const browser = await chromium.launch();
try {
  let ids = all;
  if (stale) {
    // every map whose still is missing or made for other places
    const page = await browser.newPage();
    ids = [];
    for (const id of all) {
      const res = await page.goto(`${BASE}${url(id)}`, {
        waitUntil: "domcontentloaded",
      });
      if (!res?.ok())
        throw new Error(`${url(id)} answered ${res?.status()}: is dev up?`);
      const key = await keyOn(page);
      const both = ["parchment", "ink"].every((t) =>
        existsSync(join(OUT, `${id}-${t}.webp`)),
      );
      if (key && (keys[id] !== key || !both)) ids.push(id);
    }
    await page.close();
    console.log(ids.length ? `out of date: ${ids.join(", ")}` : "all current");
  }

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
      const key = await keyOn(page);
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
      if (!found || !key) {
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
      // both themes must be drawn from the same places to count
      const same = !made[id] || made[id].key === key;
      made[id] = { key, n: same ? (made[id]?.n ?? 0) + 1 : 0 };
      console.log("wrote", file);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  // a map counts as current only once both its stills are new
  for (const [id, { key, n }] of Object.entries(made))
    if (n === 2) keys[id] = key;
  const sorted = Object.fromEntries(
    Object.entries(keys).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(KEYS, JSON.stringify(sorted, null, 2) + "\n");
}
