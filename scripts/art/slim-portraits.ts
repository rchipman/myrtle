/**
 * Writes content/art/portraits.browser.json: the portrait manifest without
 * its notes and source paths, which only the art scripts and the validator
 * read. src/lib/art.ts runs in the browser on every page, and the notes were
 * half the manifest (fast-pages, 2026-12-15: 168 KB to 84, 18 KB to 7 gzipped).
 *
 * Usage: npm run art:slim          (write it)
 *        npm run art:slim -- --check  (fail if it is out of date; pre-commit)
 */
import { readFileSync, writeFileSync } from "node:fs";

const FROM = "content/art/portraits.json";
const TO = "content/art/portraits.browser.json";

const manifest = JSON.parse(readFileSync(FROM, "utf8")) as {
  portraits: Record<string, unknown>[];
};
const slim = {
  $comment: `Made from ${FROM} by npm run art:slim; do not edit.`,
  portraits: manifest.portraits.map((p) =>
    Object.fromEntries(
      Object.entries(p).filter(([k]) => k !== "notes" && k !== "source"),
    ),
  ),
};
const text = `${JSON.stringify(slim)}\n`;

if (process.argv.includes("--check")) {
  let now = "";
  try {
    now = readFileSync(TO, "utf8");
  } catch {}
  if (now !== text) {
    console.error(`${TO} is out of date with ${FROM}: run npm run art:slim`);
    process.exit(1);
  }
} else {
  writeFileSync(TO, text);
  console.log(`${TO}: ${slim.portraits.length} portraits`);
}
