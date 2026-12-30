import { silent } from "./silent";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Every tooltip, popover and floating card stays on screen near any edge
 * (popover-portal-edge; Rob, 2026-12-21: "let's add a review of all
 * tooltips and popovers to ensure they are all portables and edge aware").
 * His case: the stop's sound menu ("Under the step") opened from the foot
 * at 390 on his iPhone ran off the right edge, its sliders cut. "That's
 * safari too so check webkit": each case runs in WebKit (iPhone, 390) and
 * Chromium (1280), and WebKit at 1280 and Chromium at 390 too.
 *
 * For each page, every native popover a button opens (`popovertarget`: the
 * jump sheets, sound menus, notes, the journey menu, the context sheets)
 * is opened with its button moved to the screen's left, right, top and
 * bottom edges in turn; the open popover must sit in the top layer (no
 * parent's overflow or transform can clip it) and wholly on screen. The
 * portaled ones opened by hover (the shared tooltip, a chip's hover card)
 * the same, where the screen has a pointer.
 */

const PAGES = [
  // the stop's foot bar: sound menu, parts list
  "/path/flood-and-tower",
  // the reader: chapter jump, reading hint, sound, narrator card, notes
  "/bible/gen/3",
  // a book: chapter and key-idea jumps, names' chips
  "/read/genesis",
  // the Atlas: its pins' cards, the journey menu
  "/atlas",
];

/** Opened by hover, on a screen with a pointer. */
const HOVERS = [
  { opener: "[data-tip]", card: 'body > [role="tooltip"]', how: "pin" },
  {
    opener: ".mention-chip, .then-now-chip, [data-hover-card]",
    card: ".then-now-pop",
    how: "pin",
  },
  { opener: ".atlas-pin", card: "[data-floating]", how: "near" },
] as const;

/** Where the opener is put for each edge, 2px in. */
const EDGES = {
  left: "left:2px;top:50%;",
  right: "right:2px;top:50%;",
  top: "left:50%;top:2px;",
  bottom: "left:50%;bottom:2px;",
} as const;

const RUNS = [
  { engine: "webkit", width: 390, phone: true },
  { engine: "chromium", width: 1280, phone: false },
  { engine: "webkit", width: 1280, phone: false },
  { engine: "chromium", width: 390, phone: true },
] as const;

/**
 * Marks the opener for an edge (data-edge-pick): the first one shown,
 * moved there, fixed, above everything else ("pin", or "move" for one
 * pressed from script, whatever covers it); or, where moving it
 * means nothing (a map pin rides a transformed marker), the one shown
 * nearest that edge ("near").
 */
async function pick(
  page: Page,
  sel: string,
  edge: keyof typeof EDGES,
  how: "pin" | "near" | "move" = "pin",
) {
  return page.evaluate(
    ([sel, edge, css, how]) => {
      document
        .querySelectorAll("[data-edge-pick]")
        .forEach((e) => e.removeAttribute("data-edge-pick"));
      const shown = [...document.querySelectorAll<HTMLElement>(sel)].filter(
        (e) => {
          const r = e.getBoundingClientRect();
          const c = getComputedStyle(e);
          return (
            r.width > 0 &&
            c.visibility !== "hidden" &&
            c.pointerEvents !== "none" &&
            c.opacity !== "0"
          );
        },
      );
      if (!shown.length) return false;
      let el = shown[0];
      if (how === "move") {
        // moved there whatever covers it: pressed from script
        el.style.cssText += `;position:fixed;inset:auto;${css}z-index:2147483000;`;
      } else if (how === "pin") {
        const was = el.style.cssText;
        el.style.cssText += `;position:fixed;inset:auto;${css}z-index:2147483000;`;
        const r = el.getBoundingClientRect();
        // a transformed parent holds a fixed child (it didn't move there),
        // or its parent's stacking leaves it under a bar: the pointer
        // couldn't reach it
        const hit = document.elementFromPoint(
          r.left + r.width / 2,
          r.top + r.height / 2,
        );
        if (
          r.left < 0 ||
          r.top < 0 ||
          r.right > innerWidth ||
          r.bottom > innerHeight ||
          (how === "pin" && !el.contains(hit))
        ) {
          el.style.cssText = was;
          how = "near";
        }
      }
      if (how === "near") {
        // on screen and not under anything else (the Atlas's list, a panel)
        const reach = shown.filter((e) => {
          const r = e.getBoundingClientRect();
          const x = r.left + Math.min(r.width, r.height) / 2;
          const y = r.top + r.height / 2;
          return (
            x > 0 &&
            y > 0 &&
            x < innerWidth &&
            y < innerHeight &&
            e.contains(document.elementFromPoint(x, y))
          );
        });
        if (!reach.length) return false;
        const d = (e: HTMLElement) => {
          const r = e.getBoundingClientRect();
          return edge === "left"
            ? r.left
            : edge === "right"
              ? -r.right
              : edge === "top"
                ? r.top
                : -r.bottom;
        };
        el = reach.reduce((a, b) => (d(b) < d(a) ? b : a));
      }
      el.setAttribute("data-edge-pick", "");
      return true;
    },
    [sel, edge, EDGES[edge], how] as const,
  );
}

/** Where a box is against the screen; out lists the edges it crosses. */
async function onScreen(page: Page, sel: string) {
  return page.evaluate((sel) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) return { missing: true };
    const r = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = innerHeight;
    const out: string[] = [];
    if (r.left < -0.5) out.push(`left ${r.left}`);
    if (r.top < -0.5) out.push(`top ${r.top}`);
    if (r.right > vw + 0.5) out.push(`right ${r.right} > ${vw}`);
    if (r.bottom > vh + 0.5) out.push(`bottom ${r.bottom} > ${vh}`);
    const open = el.matches(":popover-open");
    const layer = open || el.parentElement === document.body;
    return { out, layer, open, size: r.width * r.height };
  }, sel);
}

/** Every popover a visible button on the page opens, once each. */
async function popovers(page: Page) {
  return page.evaluate(() => {
    const seen = new Set<string>();
    for (const b of document.querySelectorAll<HTMLElement>("[popovertarget]")) {
      const id = b.getAttribute("popovertarget")!;
      const r = b.getBoundingClientRect();
      if (seen.has(id) || !r.width || !document.getElementById(id)) continue;
      seen.add(id);
    }
    return [...seen];
  });
}

async function closeAll(page: Page) {
  await page.evaluate(() =>
    document
      .querySelectorAll<HTMLElement>(":popover-open")
      .forEach((p) => p.hidePopover()),
  );
}

for (const run of RUNS) {
  for (const path of PAGES) {
    test(`popovers stay on screen at every edge: ${path}, ${run.engine} ${run.width}`, async ({
      playwright,
      baseURL,
    }) => {
      test.setTimeout(5 * 60_000);
      const browser: Browser = await playwright[run.engine].launch();
      try {
        const ctx = await browser.newContext({
          baseURL,
          viewport: { width: run.width, height: run.phone ? 844 : 900 },
          ...(run.phone && run.engine === "webkit"
            ? { isMobile: true, hasTouch: true }
            : {}),
        });
        await silent(ctx);
        const page = await ctx.newPage();
        await page.goto(path, { waitUntil: "networkidle" });
        const ids = await popovers(page);
        expect(ids.length, "popovers found").toBeGreaterThan(0);
        const bad: string[] = [];
        const checked = new Set<string>(ids);
        const elsewhere = new Set<string>();
        for (const id of ids) {
          const opener = `[popovertarget="${id}"]`;
          const target = `[id="${id}"]`;
          for (const edge of Object.keys(EDGES) as (keyof typeof EDGES)[]) {
            await page.goto(path, { waitUntil: "networkidle" });
            await closeAll(page);
            await pick(page, opener, edge, "move");
            await page
              .locator("[data-edge-pick]")
              .evaluate((e) => (e as HTMLElement).click());
            await page.waitForTimeout(350);
            const at = await onScreen(page, target);
            if ("missing" in at) bad.push(`${id} @${edge}: gone`);
            // a name in the wide reader opens in the side panel, not its
            // sheet: that, and only that, may leave the popover closed
            else if (!at.open) {
              const panel = await page.evaluate(
                ([opener]) =>
                  !!document.querySelector(opener)?.matches("[data-mention]") &&
                  !!document.querySelector("[data-panel]"),
                [opener] as const,
              );
              if (panel) elsewhere.add(id);
              else bad.push(`${id} @${edge}: did not open`);
            } else if (!at.layer)
              bad.push(`${id} @${edge}: not in the top layer`);
            else if (at.out.length)
              bad.push(`${id} @${edge}: ${at.out.join(", ")}`);
          }
        }
        if (!run.phone) {
          // the portaled ones opened by hover: the shared tooltip, a chip's
          // hover card, a map pin's card (each where the page has one)
          for (const { opener, card, how } of HOVERS) {
            for (const edge of Object.keys(EDGES) as (keyof typeof EDGES)[]) {
              await closeAll(page);
              await page.mouse.move(2, 2);
              await page.waitForTimeout(200);
              if (!(await pick(page, opener, edge, how))) break;
              checked.add(opener);
              await page.locator("[data-edge-pick]").hover({ force: true });
              await page.waitForTimeout(400);
              const at = await onScreen(page, card);
              if ("missing" in at) bad.push(`${card} @${edge}: did not show`);
              else if (!at.layer) bad.push(`${card} @${edge}: not portaled`);
              else if (at.out.length)
                bad.push(`${card} @${edge}: ${at.out.join(", ")}`);
            }
          }
        }
        console.log(
          `${path} ${run.engine} ${run.width}: ${[...checked].join(", ")}` +
            (elsewhere.size
              ? `; opened elsewhere: ${[...elsewhere].join(", ")}`
              : ""),
        );
        expect(bad, `off screen on ${path}`).toEqual([]);
      } finally {
        await browser.close();
      }
    });
  }
}
