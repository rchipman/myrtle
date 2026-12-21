import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { bibleHref } from "./bible-href";
import { BOOK_BY_OSIS } from "./books";
import { parseRef } from "./reference";
import { verseLink } from "./verse-link";

// Every "ref" string in content/, the shapes VerseLink is handed.
function refs(dir: string, out = new Set<string>()) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) refs(p, out);
    else if (e.name.endsWith(".json"))
      for (const m of readFileSync(p, "utf8").matchAll(/"ref":\s*"([^"]+)"/g))
        out.add(m[1]);
  }
  return out;
}

// What the full parser makes of a reference: the yardstick.
function parsed(ref: string) {
  const start = parseRef(ref)?.ranges[0]?.start;
  const book = start && BOOK_BY_OSIS.get(start.book);
  if (!start || !book) return undefined;
  return {
    href: `${bibleHref(start.book, start.chapter)}#bsb-v${start.verse}`,
    book: book.name,
  };
}

// reads every quote in content/ on first call: slow when the machine is busy
describe("verseLink", { timeout: 30_000 }, () => {
  it("links every quote in content/ just as the full parser would", () => {
    const all = [...refs(join(process.cwd(), "content"))];
    const differ = all.filter((r) => {
      const want = parsed(r);
      return JSON.stringify(verseLink(r)) !== JSON.stringify(want);
    });
    expect(all.length).toBeGreaterThan(1000);
    expect(differ).toEqual([]);
  });
});
