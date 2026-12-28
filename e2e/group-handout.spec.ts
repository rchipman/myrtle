import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { readQr } from "./read-qr";

/**
 * The printed group plan (group-handout-qr; Rob, 2026-12-27: "maybe it should
 * have a QR code?", and the Draft badge: "yes drop from the print page"): one
 * page on Letter and A4 from either theme, no Draft, and a QR code that reads
 * back to the page's address from the PDF itself.
 */

const DPI = 300;
const SQUARES = 29;

/** Runs a poppler tool on the PDF; output on stdout. */
const poppler = (tool: string, args: string[], pdf: Buffer) =>
  execFileSync(tool, args, { input: pdf, maxBuffer: 64 * 1024 * 1024 });

function hasPoppler() {
  try {
    execFileSync("pdftoppm", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/** The code's squares, found by its pure black (the page's ink is brown). */
async function qrOnPage(pdf: Buffer) {
  const png = poppler("pdftoppm", ["-r", `${DPI}`, "-png", "-"], pdf);
  const { data, info } = await sharp(png)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const black = (x: number, y: number) => data[y * info.width + x] < 8;
  let [left, top, right, bottom] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (black(x, y)) {
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + 1);
      }
  const side = (right - left) / SQUARES;
  return {
    inches: [(right - left) / DPI, (bottom - top) / DPI],
    modules: Array.from({ length: SQUARES }, (_, row) =>
      Array.from({ length: SQUARES }, (_, col) =>
        black(
          Math.floor(left + (col + 0.5) * side),
          Math.floor(top + (row + 0.5) * side),
        ),
      ),
    ),
  };
}

for (const theme of ["parchment", "ink"])
  for (const format of ["Letter", "A4"])
    test(`the group plan prints on one ${format} page from ${theme}, its QR code opening the page`, async ({
      page,
    }) => {
      test.skip(!hasPoppler(), "needs poppler (brew install poppler)");
      await page.goto("/groups");
      await page.evaluate((t) => {
        document.documentElement.dataset.theme = t;
      }, theme);
      // on screen: the badge stays and the code doesn't show
      await expect(page.locator("[data-handout] header")).toContainText(
        "Draft",
      );
      await expect(page.locator("[data-qr]")).toBeHidden();

      // the margins Chrome's own print dialog gives
      const margin = Object.fromEntries(
        ["top", "right", "bottom", "left"].map((side) => [side, "0.4in"]),
      );
      const pdf = await page.pdf({ format, margin });
      expect(poppler("pdfinfo", ["-"], pdf).toString()).toMatch(/Pages:\s+1\n/);
      const text = poppler("pdftotext", ["-", "-"], pdf).toString();
      expect(text).not.toMatch(/draft/i);
      expect(text).toContain("myrtlebible.org/groups");

      const code = await qrOnPage(pdf);
      for (const inches of code.inches) expect(inches).toBeCloseTo(0.9, 1);
      expect(readQr(code.modules)).toBe("https://myrtlebible.org/groups");
    });
