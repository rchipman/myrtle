/**
 * One way to say each name (narration-names-consistent): every name a voiced
 * clip says (data/audio/narration/<path>.json, by our own spelling in
 * content/people and content/places, single words) is listed in
 * content/pronounce.json, either with the respelling the narrator
 * follows (`say`) or as written (`asWritten`); and no voiced clip still
 * spells a `say` name its old way (it was voiced before the list: voice it
 * again, npm run audio:narrate -- ...).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import type { Issue } from "../../src/lib/content/load";

const FILE = "content/pronounce.json";
const read = (f: string) => JSON.parse(readFileSync(f, "utf8"));

/** Single-word names we link to the index of names, lowercase. */
export function nameWords(): Set<string> {
  const out = new Set<string>();
  for (const id of Object.keys(read("data/names/links.json"))) {
    for (const d of ["people", "places"]) {
      const f = `content/${d}/${id}.json`;
      if (!existsSync(f)) continue;
      const toks = String(read(f).name ?? "")
        .split(/[\s-]+/)
        .filter(Boolean);
      if (toks.length === 1 && toks[0].length >= 3)
        out.add(toks[0].toLowerCase().replace(/['’]s$/, ""));
    }
  }
  return out;
}

export function checkPronounce(): Issue[] {
  const table = read(FILE) as {
    say: Record<string, { say: string }>;
    asWritten: string[];
  };
  const decided = new Set([...Object.keys(table.say), ...table.asWritten]);
  const words = nameWords();
  const issues: Issue[] = [];
  const dir = "data/audio/narration";
  const missing = new Map<string, string>();
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".json") || f.endsWith(".words.json")) continue;
    const clips = read(`${dir}/${f}`) as Record<string, { text?: string }>;
    for (const [key, c] of Object.entries(clips)) {
      // an initialism with a respelling (YHWH, BSB) is never sent as letters
      // (go-further-initialisms-said)
      for (const m of (c.text ?? "").matchAll(/\b[A-Z]{2,}\b/g))
        if (table.say[m[0]])
          issues.push({
            file: `${dir}/${f}`,
            path: key,
            level: "error",
            message: `says ${m[0]} letter by letter, which ${FILE} respells as ${table.say[m[0]].say}: voice the clip again`,
          });
      const flagged = new Set<string>();
      for (const m of (c.text ?? "").matchAll(/\b[A-Z][a-z]+(?:['’]s)?\b/g)) {
        const w = m[0].toLowerCase().replace(/['’]s$/, "");
        if (!words.has(w)) continue;
        if (table.say[w]) {
          if (flagged.has(w)) continue;
          flagged.add(w);
          issues.push({
            file: `${dir}/${f}`,
            path: key,
            level: "error",
            message: `says ${m[0]}, which ${FILE} respells as ${table.say[w].say}: voice the clip again`,
          });
        } else if (!decided.has(w) && !missing.has(w))
          missing.set(w, `${dir}/${f}`);
      }
    }
  }
  for (const [w, file] of missing)
    issues.push({
      file,
      level: "error",
      message: `${w} is a name the narration says with no entry in ${FILE}: add it to asWritten, or to say with a respelling`,
    });
  return issues;
}
