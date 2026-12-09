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
import { BookArtImage } from "../../src/lib/content/schema";
import { checkPicture } from "./pictures";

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
      const cueFile = json<CueFile>(join(root, file));
      let next = 1;
      cueFile.scenes?.forEach((s, i) => {
        const path = `scenes.${i}`;
        const bad = (message: string) =>
          issues.push({ file, path, message, level: "error" });
        const verses = cueVerses(s.at);
        if (!verses?.length || verses.some((v) => v < 1 || v > last))
          return bad(`verses "${s.at}" are not in the chapter (1-${last})`);
        if (verses[0] !== next)
          bad(
            `scenes run in order without gaps: this one should start at ${next}`,
          );
        next = verses.at(-1)! + 1;
        if (!s.title.trim()) bad("a scene needs a title");
        if (
          s.summary !== undefined &&
          (s.summary.trim().length < 40 || s.summary.length > 280)
        )
          bad(
            `a scene summary is a tweet: 40 to 280 characters (this one is ${s.summary.length})`,
          );
        for (const id of [...(s.place ? [s.place] : []), ...(s.cast ?? [])])
          if (!names.has(id)) bad(`"${id}" is not in the index of names`);
        s.notes?.forEach((n, j) => {
          const at = cueVerses(n.at);
          if (!at?.length || at[0] < verses[0] || at[0] > verses.at(-1)!)
            bad(`note ${j} is at "${n.at}", outside the scene (${s.at})`);
          const twin = cueFile.cues.find(
            (c) => c.text && overlap(c.text, n.text) >= 0.5,
          );
          if (twin)
            issues.push({
              file,
              path: `${path}.notes.${j}.text`,
              message: `repeats the panel's "${twin.title}" note; say something new`,
              level: "warning",
            });
          for (const x of lintProse([n.text]))
            issues.push({
              file,
              path: `${path}.notes.${j}.text`,
              message: x.excerpt ? `${x.message}: “${x.excerpt}”` : x.message,
              level: x.level,
            });
        });
      });
      // pictures for listening: in the chapter, in order, each on disk and credited
      let after = 0;
      cueFile.pictures?.forEach((p, i) => {
        const path = `pictures.${i}`;
        const bad = (message: string) =>
          issues.push({ file, path, message, level: "error" });
        const verses = cueVerses(p.at);
        if (!verses?.length || verses.some((v) => v < 1 || v > last))
          return bad(`verses "${p.at}" are not in the chapter (1-${last})`);
        if (verses[0] <= after) bad("pictures run in order and don't overlap");
        after = verses.at(-1)!;
        const parsed = BookArtImage.safeParse(p.image);
        if (!parsed.success)
          return bad(
            `the image doesn't read: ${parsed.error.issues[0]?.message}`,
          );
        if (!existsSync(join(root, "public", p.image.src)))
          bad(`no file at public${p.image.src}`);
        for (const x of checkPicture(parsed.data, "image", (src) =>
          existsSync(join(root, "public", src)),
        ))
          issues.push({
            file,
            path: `${path}.${x.path}`,
            message: x.message,
            level: "error",
          });
      });
      if (cueFile.scenes?.length && next !== last + 1)
        issues.push({
          file,
          path: "scenes",
          message: `the scenes stop at verse ${next - 1} of ${last}`,
          level: "error",
        });
      cueFile.cues.forEach((c, i) => {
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

/** Small words that say nothing about what a note is about. */
const SMALL = new Set(
  "the and for with from that this these those was were are its his her their they them not only many some about who which what when than then also into more most can could would may might has had have there here very".split(
    " ",
  ),
);
const keyWords = (t: string) =>
  new Set(
    (t.toLowerCase().match(/[a-z]+/g) ?? []).filter(
      (w) => w.length > 2 && !SMALL.has(w),
    ),
  );
/** The share of the shorter text's key words the other also uses. */
export function overlap(a: string, b: string) {
  const x = keyWords(a);
  const y = keyWords(b);
  let shared = 0;
  for (const w of x) if (y.has(w)) shared++;
  return shared / Math.max(1, Math.min(x.size, y.size));
}
