import { execFileSync } from "node:child_process";
import type { Page } from "@playwright/test";
import sharp from "sharp";

/** Printing a page to PDF and reading it back (group-handout, idea-print). */

const DPI = 300;

/** Runs a poppler tool on the PDF; output on stdout. */
export const poppler = (tool: string, args: string[], pdf: Buffer) =>
  execFileSync(tool, args, { input: pdf, maxBuffer: 64 * 1024 * 1024 });

export function hasPoppler() {
  try {
    execFileSync("pdftoppm", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/** The page printed from a theme, with the margins Chrome's print dialog gives. */
export async function printed(page: Page, theme: string, format: string) {
  // hydrated, so PrintInParchment is listening, and in its own fonts
  await page.waitForLoadState("networkidle");
  await page.evaluate(async (t) => {
    document.documentElement.dataset.theme = t;
    await document.fonts.ready;
  }, theme);
  const pdf = await page.pdf({
    format,
    // iPhone Safari always prints the grounds, so a tint must show here
    printBackground: true,
    margin: { top: "0.4in", right: "0.4in", bottom: "0.4in", left: "0.4in" },
  });
  return {
    pdf,
    sheets: Number(
      poppler("pdfinfo", ["-"], pdf)
        .toString()
        .match(/Pages:\s+(\d+)/)?.[1],
    ),
    text: poppler("pdftotext", ["-layout", "-", "-"], pdf).toString(),
  };
}

/** How much of a sheet is bare white paper, from 0 to 1. */
export async function whiteShare(pdf: Buffer, sheet: number) {
  const png = poppler(
    "pdftoppm",
    ["-r", "50", "-f", `${sheet}`, "-l", `${sheet}`, "-png", "-"],
    pdf,
  );
  const data = await sharp(png).greyscale().raw().toBuffer();
  return data.reduce((n, v) => n + (v === 255 ? 1 : 0), 0) / data.length;
}

/**
 * The QR code on one sheet: the box is where the page put it, at 0.9 inch,
 * found by its top left eye (a black ring seven squares across, whose top row
 * and left column are both unbroken), so text in pure black doesn't confuse it.
 */
export async function qrOnSheet(pdf: Buffer, sheet: number, squares: number) {
  const png = poppler(
    "pdftoppm",
    ["-r", `${DPI}`, "-f", `${sheet}`, "-l", `${sheet}`, "-png", "-"],
    pdf,
  );
  const { data, info } = await sharp(png)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const black = (x: number, y: number) =>
    x >= 0 &&
    y >= 0 &&
    x < info.width &&
    y < info.height &&
    data[y * info.width + x] < 128;
  const run = (x: number, y: number, dx: number, dy: number) => {
    let n = 0;
    while (black(x + n * dx, y + n * dy)) n++;
    return n;
  };
  const eye = ((0.9 * DPI) / squares) * 7;
  const near = (n: number) => Math.abs(n - eye) <= 3;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++) {
      if (!black(x, y) || black(x - 1, y) || black(x, y - 1)) continue;
      if (!near(run(x, y, 1, 0)) || !near(run(x, y, 0, 1))) continue;
      const side = run(x, y, 1, 0) / 7;
      const modules = Array.from({ length: squares }, (_, row) =>
        Array.from({ length: squares }, (_, col) =>
          black(
            Math.floor(x + ((col + 0.5) * 0.9 * DPI) / squares),
            Math.floor(y + ((row + 0.5) * 0.9 * DPI) / squares),
          ),
        ),
      );
      return { inches: (side * squares) / DPI, modules };
    }
  throw new Error(`No QR code on sheet ${sheet}`);
}
