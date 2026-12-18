// Lists the key-idea cards whose text does not fit at the grid size (the red
// ones on /tfl/card-fit). Needs `next dev` running: node scripts/check/card-fit.mjs [url]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] ?? "http://127.0.0.1:3000/tfl/card-fit";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(url, { waitUntil: "networkidle", timeout: 180000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1500);
const bad = await page.$$eval("[data-card]", (els) =>
  els
    .filter((e) => e.querySelector(".ring-red-600"))
    .map((e) => e.getAttribute("data-card")),
);
const total = await page.$$eval("[data-card]", (els) => els.length);
await browser.close();
console.log(
  `${total} cards, ${bad.length} do not fit (they scroll inside the card)`,
);
for (const b of bad) console.log(" ", b);
process.exit(bad.length ? 2 : 0);
