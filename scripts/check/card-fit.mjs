// How far each key-idea card's text scrolls at the grid size (240 px), from
// /tfl/card-fit. A card may scroll, with its "more" chevron (Rob, 2026-12-11:
// type large enough to read matters more than never scrolling), but not
// forever (Rob, 2026-12-18): a card hiding more than CAP px of text fails.
// Needs `next dev` running:
//   node scripts/check/card-fit.mjs [url] [--all]   (--all lists every card that scrolls)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

/** Most text a 240 px card may hide below its fold, in px (key-idea-flip). */
export const CAP = 90;

const args = process.argv.slice(2);
const all = args.includes("--all");
const url =
  args.find((a) => !a.startsWith("--")) ?? "http://127.0.0.1:3000/tfl/card-fit";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(url, { waitUntil: "networkidle", timeout: 180000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1500);
const cards = await page.$$eval("[data-card]", (els) =>
  els.map((e) => {
    const body = e.querySelector("[data-card-body]");
    return {
      id: e.getAttribute("data-card"),
      hidden: body ? Math.max(0, body.scrollHeight - body.clientHeight) : null,
    };
  }),
);
await browser.close();
if (!cards.length) {
  console.error(`No cards on ${url}: is the page up?`);
  process.exit(1);
}
const blind = cards.filter((c) => c.hidden === null);
if (blind.length) {
  console.error(
    `${blind.length} cards have no [data-card-body] to measure, e.g. ${blind[0].id}`,
  );
  process.exit(1);
}
const scroll = cards
  .filter((c) => c.hidden > 2)
  .sort((a, b) => b.hidden - a.hidden);
const over = scroll.filter((c) => c.hidden > CAP);
console.log(
  `${cards.length} cards: ${scroll.length} scroll inside the card, ${over.length} hide more than ${CAP} px`,
);
for (const c of all ? scroll : over) console.log(`  ${c.hidden}px  ${c.id}`);
process.exit(over.length ? 2 : 0);
