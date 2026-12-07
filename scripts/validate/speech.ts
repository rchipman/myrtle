/**
 * Checks the tagged dialogue in content/speech/ (src/lib/speech-tags.ts):
 * every quote still sits on its marks in the BSB text and spans the words it
 * records, and every speaker is in the index of names. Quotes not yet read
 * through are counted, one warning per book, so the reader can show them
 * (marked draft) while the read-through goes on.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Issue } from "../../src/lib/content/load";
import type { SpeechFile, TaggedQuote } from "../../src/lib/speech-tags";

export function checkSpeech(root = process.cwd()): Issue[] {
  const issues: Issue[] = [];
  const dir = join(root, "content/speech");
  if (!existsSync(dir)) return issues;
  const ids = new Set(
    (
      JSON.parse(
        readFileSync(join(root, "data/names/entities.json"), "utf8"),
      ) as { id: string }[]
    ).map((e) => e.id),
  );
  for (const book of readdirSync(dir)) {
    const bookFile = join(root, "content/books", book, "book.json");
    if (!existsSync(bookFile)) {
      issues.push({
        file: `content/speech/${book}`,
        message: `no book "${book}"`,
        level: "error",
      });
      continue;
    }
    const osis = (
      JSON.parse(readFileSync(bookFile, "utf8")) as { osis: string }
    ).osis;
    let unchecked = 0;
    for (const name of readdirSync(join(dir, book))) {
      const file = `content/speech/${book}/${name}`;
      const data = JSON.parse(
        readFileSync(join(root, file), "utf8"),
      ) as SpeechFile;
      const textFile = join(
        root,
        "data/bible/bsb",
        osis,
        `${data.chapter}.json`,
      );
      if (!existsSync(textFile) || name !== `${data.chapter}.json`) {
        issues.push({ file, message: "no such chapter", level: "error" });
        continue;
      }
      const text = new Map(
        (
          JSON.parse(readFileSync(textFile, "utf8")) as {
            verses: { v: number; text?: string }[];
          }
        ).verses.map((v) => [v.v, v.text ?? ""]),
      );
      const seen = new Set<string>();
      const err = (q: TaggedQuote, message: string) =>
        issues.push({ file, path: q.id, message, level: "error" });
      for (const q of data.quotes) {
        if (seen.has(q.id)) err(q, "duplicate id");
        seen.add(q.id);
        const open = text.get(q.from[0])?.[q.from[1]];
        const close = text.get(q.to[0])?.[q.to[1] - 1];
        if (!open || !/[“‘]/.test(open))
          err(q, "doesn't start on an opening quotation mark");
        if (!q.open && (!close || !/[”’]/.test(close)))
          err(q, "doesn't end on a closing quotation mark");
        const words: string[] = [];
        for (let v = q.from[0]; v <= q.to[0]; v++) {
          const t = text.get(v) ?? "";
          words.push(
            t.slice(
              v === q.from[0] ? q.from[1] : 0,
              v === q.to[0] ? q.to[1] : t.length,
            ),
          );
        }
        if (words.join(" ") !== q.text)
          err(q, "its text no longer matches the BSB (re-run speech:extract)");
        if (q.who && !ids.has(q.who))
          err(q, `speaker "${q.who}" isn't in the index of names`);
        for (const ref of [q.within, q.goesOn])
          if (ref && !data.quotes.some((x) => x.id === ref))
            err(q, `refers to "${ref}", which isn't in the chapter`);
        if (q.checked && !q.who && !q.label)
          err(q, "checked, but no speaker: give `who` or `label`");
        if (!q.checked) unchecked++;
      }
    }
    if (unchecked)
      issues.push({
        file: `content/speech/${book}`,
        message: `${unchecked} quote(s) not yet read through (step 5d)`,
        level: "warning",
      });
  }
  return issues;
}
