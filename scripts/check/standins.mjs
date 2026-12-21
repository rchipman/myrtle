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
 *   npm run check:standins -- --base http://127.0.0.1:3000 [--json out.json]
 *
 * Lists each kind with its count and the first pages, and exits 1 on any.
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
const KINDS = ["pages", "books", "ideas", "chapters", "sheets", "reference"];
const MORE = ["dives", "paths"];

const urls = [];
for (const kind of [...KINDS, ...MORE]) {
  const xml = await (await fetch(`${base}/sitemap-${kind}.xml`)).text();
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const path = new URL(m[1]).pathname;
    urls.push(path);
    // an idea's open page (the reader, page by page) is not in the sitemap
    const idea = kind === "ideas" && path.match(/^\/read\/([^/]+)\/([^/]+)$/);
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
process.exit(found.length || failed ? 1 : 0);
