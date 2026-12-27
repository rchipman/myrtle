/**
 * What a path passes over, for writing the bridges that cross it
 * (path-writing-checks): each stop's key-idea verse ranges, then the BSB text
 * between one stop and the next.
 *
 *   npm run path:gaps -- <path> [--refs]     (--refs: the ranges, no text)
 *
 * A stop is where its key ideas' `verses` are (their first `whereToRead`
 * where an idea has none). The gap runs from the last verse the path has read
 * in the next stop's book. On a jump between books it is in two parts: the
 * rest of the chapter the path leaves, and the lead-up to where it lands (from
 * the start of the chapter before, in a book the path hasn't read). A stop
 * that starts before where the path has already read has no gap; it says so.
 * An idea reads its first ref and the refs that carry on from it, in the same
 * chapter or the next. A ref further off or in another book is a
 * cross-reference: listed, never counted as read.
 * Side stops are left out: they hang off the road, not in it.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { BOOK_BY_OSIS } from "../../src/lib/bible/books";
import {
  expandRef,
  parseRef,
  type VerseId,
} from "../../src/lib/bible/reference";
import { getChapter } from "../../src/lib/bible/text-core";

export type GapIdea = { id: string; verses?: string[]; whereToRead?: string[] };
export type GapStop = { id: string; ideas: GapIdea[] };
/** A run of verses the path passes over. */
export type Gap = { ref: string; verses: { key: string; text: string }[] };

/** The refs a stop's ideas read, in the ideas' order. */
export const ideaRefs = (k: GapIdea) =>
  k.verses?.length ? k.verses : (k.whereToRead ?? []).slice(0, 1);

const before = (a: VerseId, b: VerseId) =>
  a.chapter - b.chapter || a.verse - b.verse;

/** Every verse a stop reads: each idea's passage, without cross-references. */
const stopVerses = (stop: GapStop) =>
  stop.ideas.flatMap((k) => {
    const read: VerseId[] = [];
    for (const r of ideaRefs(k)) {
      if (!parseRef(r)) throw new Error(`${stop.id}: can't read "${r}"`);
      const verses = expandRef(r);
      const last = read[read.length - 1];
      if (
        !last ||
        (verses[0].book === last.book &&
          Math.abs(verses[0].chapter - last.chapter) <= 1)
      )
        read.push(...verses);
    }
    return read;
  });

/** The verses after `from` and before `to`, in one book; null if none. */
export function gapBetween(from: VerseId, to: VerseId): Gap | null {
  const verses: (VerseId & { text: string })[] = [];
  for (
    let chapter = Math.max(1, from.chapter);
    chapter <= to.chapter;
    chapter++
  )
    for (const { v: verse, text } of getChapter("BSB", from.book, chapter)
      .verses) {
      const id = { book: from.book, chapter, verse };
      if (before(id, from) > 0 && before(id, to) < 0)
        verses.push({ ...id, text });
    }
  if (verses.length === 0) return null;
  const a = verses[0];
  const b = verses[verses.length - 1];
  const name = BOOK_BY_OSIS.get(from.book)?.name ?? from.book;
  const end =
    a.chapter === b.chapter ? `${b.verse}` : `${b.chapter}:${b.verse}`;
  return {
    ref: `${name} ${a.chapter}:${a.verse}${before(a, b) ? `-${end}` : ""}`,
    verses: verses.map((v) => ({
      key: `${v.chapter}:${v.verse}`,
      text: v.text,
    })),
  };
}

/** Each stop, with the text the path passes over on the way to it. */
export function pathGaps(stops: GapStop[]) {
  // the furthest verse read so far in each book
  const read = new Map<string, VerseId>();
  let lastBook: string | undefined;
  return stops.map((stop) => {
    const verses = stopVerses(stop);
    const gaps: { what: "left" | "between" | "lead-up"; gap: Gap }[] = [];
    const add = (what: (typeof gaps)[number]["what"], gap: Gap | null) => {
      if (gap) gaps.push({ what, gap });
    };
    let back = false;
    if (verses.length > 0) {
      const { book } = verses[0];
      const start = verses
        .filter((v) => v.book === book)
        .reduce((a, v) => (before(v, a) < 0 ? v : a));
      const left = lastBook ? read.get(lastBook) : undefined;
      if (left && left.book !== book)
        add("left", gapBetween(left, { ...left, verse: Infinity }));
      const seen = read.get(book);
      back = !!seen && before(start, seen) <= 0;
      if (seen && !back) add("between", gapBetween(seen, start));
      if (!seen && lastBook)
        add(
          "lead-up",
          gapBetween({ book, chapter: start.chapter - 1, verse: 0 }, start),
        );
    }
    for (const v of verses) {
      const far = read.get(v.book);
      if (!far || before(v, far) > 0) read.set(v.book, v);
      lastBook = v.book;
    }
    return { stop, gaps, back };
  });
}

function readIdeas() {
  const out = new Map<string, GapIdea>();
  const roots = ["content/books", "content/beyond"].flatMap((root) =>
    readdirSync(root).map((b) => join(root, b, "ideas")),
  );
  for (const dir of roots.filter((d) => existsSync(d)))
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
      const k = JSON.parse(readFileSync(join(dir, f), "utf8")) as GapIdea;
      out.set(k.id, k);
    }
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const refsOnly = args.includes("--refs");
  const id = args.find((a) => !a.startsWith("--"));
  const file = `content/paths/${id}.json`;
  if (!id || !existsSync(file)) {
    const all = readdirSync("content/paths").filter((f) => f.endsWith(".json"));
    console.error(
      `npm run path:gaps -- <path> [--refs], one of: ${all.map((f) => f.replace(".json", "")).join(", ")}`,
    );
    process.exit(1);
  }
  const ideas = readIdeas();
  const path = JSON.parse(readFileSync(file, "utf8")) as {
    sessions: { id: string; ideas: string[] }[];
  };
  const stops = path.sessions.map((s) => ({
    id: s.id,
    ideas: s.ideas.map((k) => {
      const idea = ideas.get(k);
      if (!idea) throw new Error(`${s.id}: no key idea "${k}"`);
      return idea;
    }),
  }));
  const label = {
    left: "the rest of the chapter it leaves",
    between: "between",
    "lead-up": "the lead-up to where it lands",
  };
  pathGaps(stops).forEach(({ stop, gaps, back }, i) => {
    for (const { what, gap } of gaps) {
      const n = gap.verses.length;
      console.log(
        `\n  -- ${label[what]}: ${gap.ref} (${n} ${n === 1 ? "verse" : "verses"})`,
      );
      if (!refsOnly)
        for (const v of gap.verses) console.log(`     ${v.key} ${v.text}`);
    }
    if (back) console.log("\n  -- goes back over a part already read");
    else if (i > 0 && gaps.length === 0) console.log("\n  -- nothing between");
    console.log(`\n${i + 1}. ${stop.id}`);
    for (const k of stop.ideas)
      console.log(`   ${k.id}: ${ideaRefs(k).join("; ")}`);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
