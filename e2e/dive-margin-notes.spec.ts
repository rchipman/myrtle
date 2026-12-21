import { expect, test } from "@playwright/test";

/*
 * A deep dive's Did you know? notes never add height to the column
 * (dive-quote-spacing, Rob 2026-12-21: a long note's overhang pushed pull
 * quotes, Bible quotes, views and the next section's picture down). Every
 * sitting of both dives, at 390, 1280 and 1680, with the text at its
 * smallest, its default and its largest.
 */
const SITTINGS = ["abraham", "moses"].flatMap((d) =>
  ["the-story", "the-world", "the-readings", "the-legacy"].map(
    (s) => `/deep-dives/${d}/${s}`,
  ),
);

for (const width of [390, 1280, 1680])
  for (const size of [1, 3, 7])
    test.describe(`at ${width}, text size ${size}`, () => {
      test.use({ viewport: { width, height: 900 } });
      for (const path of SITTINGS)
        test(`${path}: notes leave the column alone`, async ({ page }) => {
          await page.addInitScript((n) => {
            localStorage.setItem("myrtle-reading", JSON.stringify({ size: n }));
          }, size);
          await page.goto(path);
          await page.waitForLoadState("networkidle");
          const m = await page.evaluate(() => {
            // how far each section's body runs past its last block and the
            // floats in the column (a side picture), as a note once made it
            const overhang = [
              ...document.querySelectorAll("section .flow-root"),
            ].map((body) => {
              const blocks = [
                ...body.children,
                ...body.querySelectorAll("figure"),
              ];
              const foot = Math.max(
                ...blocks.map((b) => b.getBoundingClientRect().bottom),
              );
              return body.getBoundingClientRect().bottom - foot;
            });
            const notes = [
              ...document.querySelectorAll<HTMLElement>("[data-margin-note]"),
            ].map((n) => n.getBoundingClientRect());
            const overlaps = notes.filter(
              (n, i) => i > 0 && n.top < notes[i - 1].bottom,
            ).length;
            // a pull quote sits evenly between its rules
            const quotes = [
              ...document.querySelectorAll("section blockquote.border-y"),
            ].map((q) => {
              const box = q.getBoundingClientRect();
              const top = q.firstElementChild!.getBoundingClientRect().top;
              const end = q.lastElementChild!.getBoundingClientRect().bottom;
              return Math.abs(top - box.top - (box.bottom - end));
            });
            const offscreen = notes.filter((n) => n.right > innerWidth).length;
            // where each note sits: out of the flow beside the article (its
            // anchor of no height) from 1280, in the column below that
            const article = document
              .querySelector("article")!
              .getBoundingClientRect().right;
            const placed = [
              ...document.querySelectorAll<HTMLElement>("[data-margin-note]"),
            ].map((n) => ({
              position: getComputedStyle(n).position,
              anchor: n.parentElement!.getBoundingClientRect().height,
              clear: n.getBoundingClientRect().left - article,
            }));
            return { overhang, overlaps, quotes, offscreen, placed };
          });
          // every sitting of both dives has sections and a Did you know?
          expect(m.overhang.length).toBeGreaterThan(0);
          expect(m.placed.length).toBeGreaterThan(0);
          for (const p of m.placed)
            if (width >= 1280) {
              expect(p.position).toBe("absolute");
              expect(p.anchor).toBe(0);
              expect(p.clear).toBeGreaterThanOrEqual(8);
            } else expect(p.position).toBe("static");
          // a block's own bottom margin (my-8) is the most a body may run on
          for (const h of m.overhang) expect(h).toBeLessThanOrEqual(41);
          expect(m.overlaps).toBe(0);
          expect(m.offscreen).toBe(0);
          for (const q of m.quotes) expect(q).toBeLessThanOrEqual(4);
        });
    });
