/**
 * Checks the read-along's cues (content/books/<id>/cues/<chapter>.json,
 * src/lib/content/chapter-cues.ts): the verses are in the chapter, and each
 * points at something the panel can show: God, a name in the index, an
 * event of the book's map, one of its key ideas, a Then & Now entry, or a
 * thing with its own title and note (in plain words, like any reader copy).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Issue } from "../../src/lib/content/load";
import { lintProse } from "../../src/lib/content/style";
import { cueVerses, type CueFile } from "../../src/lib/cues";

const json = <T>(file: string) => JSON.parse(readFileSync(file, "utf8")) as T;

export function checkCues(root = process.cwd()): Issue[] {
  const issues: Issue[] = [];
  const books = join(root, "content/books");
  const names = new Set(
    json<{ id: string }[]>(join(root, "data/names/entities.json")).map(
      (e) => e.id,
    ),
  );
  const words = new Set(
    readdirSync(join(root, "content/reference")).map((f) =>
      f.replace(/\.json$/, ""),
    ),
  );
  for (const book of readdirSync(books)) {
    const dir = join(books, book, "cues");
    if (!existsSync(dir)) continue;
    const { osis } = json<{ osis: string }>(join(books, book, "book.json"));
    const mapFile = join(books, book, "map.json");
    const events = new Set(
      existsSync(mapFile)
        ? json<{ events: { id: string }[] }>(mapFile).events.map((e) => e.id)
        : [],
    );
    const ideasDir = join(books, book, "ideas");
    const ideas = new Set(
      existsSync(ideasDir)
        ? readdirSync(ideasDir).map((f) => f.replace(/\.json$/, ""))
        : [],
    );
    for (const name of readdirSync(dir)) {
      const file = `content/books/${book}/cues/${name}`;
      const textFile = join(root, "data/bible/bsb", osis, name);
      if (!existsSync(textFile)) {
        issues.push({ file, message: "no such chapter", level: "error" });
        continue;
      }
      const last =
        json<{ verses: { v: number }[] }>(textFile).verses.at(-1)?.v ?? 0;
      json<CueFile>(join(root, file)).cues.forEach((c, i) => {
        const path = `cues.${i}`;
        const bad = (message: string) =>
          issues.push({ file, path, message, level: "error" });
        const verses = cueVerses(c.at);
        if (!verses?.length || verses.some((v) => v < 1 || v > last))
          bad(`verses "${c.at}" are not in the chapter (1-${last})`);
        const [kind, id] = c.to.split(":");
        if (c.to === "god" || (kind === "name" && names.has(id))) return;
        if (kind === "event" && events.has(id)) return;
        if (kind === "idea" && ideas.has(id)) return;
        if (kind === "word" && words.has(id)) return;
        if (c.to === "thing") {
          if (!c.title?.trim() || !c.text?.trim())
            bad("a thing needs a title and a note");
          else
            for (const s of lintProse([c.text]))
              issues.push({
                file,
                path: `${path}.text`,
                message: s.excerpt ? `${s.message}: “${s.excerpt}”` : s.message,
                level: s.level,
              });
          return;
        }
        bad(`"${c.to}" is not something the panel shows`);
      });
    }
  }
  return issues;
}
