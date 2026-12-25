#!/usr/bin/env node
/**
 * No stand-in where a picture belongs (image-placeholder-sweep): fetches every
 * sitemap page and every key idea's open page from a running server and
 * counts the stand-ins each one draws. Each stand-in carries `data-standin`
 * (hatched, number, icon, empty) and `data-standin-for` (what it stands for):
 * see round-pic.tsx, chapter-panel.tsx, idea-page-parts.tsx and the others
 * that set it. Painted stand-in medallions and the icons shown only with AI
 * art off are the design, so they carry no marker.
 *
 *   npm run check:standins -- --base http://127.0.0.1:3000 [--json out.json] [--slots] [--sample n]
 *
 * Lists each kind with its count and the first pages, and exits 1 on any.
 * --slots fails only on an empty slot, hatched or empty, which no reader
 * page may show (idea-page-no-empty-slot, Rob, 2026-12-25: "if there is no
 * picture we dont want the layout to leave space for a placehodler"); a
 * number or kind icon in a ring is a designed stand-in and is listed only.
 * The server HTML holds every slot, hidden ones too (the chapter panel is
 * closed until the reader opens it), so no browser is needed.
 */
import { writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i < 0 ? d : args[i + 1];
};
const base = opt("--base", "http://127.0.0.1:3000").replace(/\/$/, "");
const json = opt("--json");
const slotsOnly = args.includes("--slots");
// --sample n: the first n pages of each sitemap, for a quick look at every
// kind of page (a dev server compiles each page on first visit)
const sample = Number(opt("--sample", "0")) || Infinity;
const SLOTS = new Set(["hatched", "empty"]);
/** The <loc>s of a sitemap file on the server; a missing or empty one fails the check. */
async function locs(file) {
  const res = await fetch(`${base}/${file}`);
  const xml = await res.text();
  const found = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => new URL(m[1]).pathname,
  );
  if (!res.ok || !found.length) {
    console.error(`${file}: ${res.status}, ${found.length} entries`);
    process.exit(1);
  }
  return found;
}

// every sitemap the index lists, so a new kind is swept without a change here
const urls = [];
for (const file of await locs("sitemap.xml")) {
  for (const path of (await locs(file.slice(1))).slice(0, sample)) {
    urls.push(path);
    // an idea's open page (the reader, page by page) is not in the sitemap
    const idea =
      file === "/sitemap-ideas.xml" && path.match(/^\/read\/([^/]+)\/([^/]+)$/);
    if (idea) urls.push(`/read/${idea[1]}/open/${idea[2]}`);
  }
}

const marker = /data-standin="([^"]+)"(?:\s+data-standin-for="([^"]*)")?/g;
const unescape = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");
const found = [];
let next = 0;
let failed = 0;
async function worker() {
  while (next < urls.length) {
    const path = urls[next++];
    const res = await fetch(base + path).catch(() => undefined);
    if (!res?.ok) {
      failed++;
      console.error(`${path}: ${res?.status ?? "no answer"}`);
      continue;
    }
    for (const m of (await res.text()).matchAll(marker))
      found.push({ path, kind: m[1], what: unescape(m[2] ?? "") });
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

const byKind = Map.groupBy(found, (f) => f.kind);
for (const [kind, rows] of byKind) {
  console.log(`${kind}: ${rows.length}`);
  for (const r of rows.slice(0, 10)) console.log(`  ${r.path}  ${r.what}`);
}
if (json) writeFileSync(json, JSON.stringify(found, null, 1));
console.log(
  `${urls.length} pages, ${found.length} stand-ins${failed ? `, ${failed} pages failed` : ""}`,
);
const failing = slotsOnly ? found.filter((f) => SLOTS.has(f.kind)) : found;
if (slotsOnly) console.log(`${failing.length} empty slots`);
process.exit(failing.length || failed ? 1 : 0);
