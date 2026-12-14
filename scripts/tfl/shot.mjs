#!/usr/bin/env node
/**
 * A before or after picture for the request loop (/tfl/requests).
 *
 *   node scripts/tfl/shot.mjs <page path> <name> [--width 1280] [--full]
 *
 * Opens one tab on the dev server (localhost:3000, or BASE_URL), waits for
 * the page to settle, and writes docs/requests/<name>.jpg. Put the name in
 * the item's before: or after: field. Keep it light: one page at a time,
 * never beside a build.
 */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const flag = (k) => {
  const i = args.indexOf(k);
  return i < 0
    ? undefined
    : (args.splice(i, k === "--full" ? 1 : 2)[1] ?? true);
};
const width = Number(flag("--width") ?? 1280);
const full = flag("--full") !== undefined;
const [path, name] = args;
if (!path?.startsWith("/") || !/^[\w.-]+$/.test(name ?? "")) {
  console.error("usage: shot.mjs </page/path> <name> [--width 1280] [--full]");
  process.exit(1);
}
const base = process.env.BASE_URL ?? "http://localhost:3000";
const dir = join(process.cwd(), "docs/requests");
mkdirSync(dir, { recursive: true });
const file = join(dir, name.endsWith(".jpg") ? name : `${name}.jpg`);

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 60_000 });
  // The dev note box would be in every picture: hide it.
  await page.addStyleTag({ content: ".fixed.right-4.bottom-4{display:none}" });
  await page.screenshot({
    path: file,
    type: "jpeg",
    quality: 80,
    fullPage: full,
  });
  console.log(file.replace(`${process.cwd()}/`, ""));
} finally {
  await browser.close();
}
