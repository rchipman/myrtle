/**
 * Guided reflections (docs/plans/reflections.md): a set of questions for the
 * end of each arc of a book and for the end of the book, read from
 * content/reflections/{book}/{arc id}.json and book.json. Books without files
 * keep their single prompt.
 */
import "server-only";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { parseRef } from "@/lib/bible/reference";
import { getContent } from "./site-content";

const Question = z.object({
  step: z.enum(["god", "people", "world", "me", "life"]),
  text: z.string().min(1),
  ref: z.string().optional(),
  from: z.string().optional(),
});
const SetFile = z.object({
  book: z.string(),
  arc: z.string(),
  title: z.string(),
  range: z.string().optional(),
  status: z.string().optional(),
  questions: z.array(Question).min(1),
});

export type GuidedQuestion = Pick<
  z.infer<typeof Question>,
  "step" | "text" | "ref"
>;
export type GuidedSet = {
  title: string;
  range?: string;
  draft: boolean;
  questions: GuidedQuestion[];
};
/** An arc's set, with the chapters it runs over in this book. */
export type GuidedArc = { from: number; to: number; set: GuidedSet };

const DIR = join(process.cwd(), "content", "reflections");

function readSet(file: string): GuidedSet {
  const f = SetFile.parse(JSON.parse(readFileSync(file, "utf8")));
  return {
    title: f.title,
    range: f.range,
    draft: f.status !== "approved",
    questions: f.questions.map(({ step, text, ref }) =>
      ref ? { step, text, ref } : { step, text },
    ),
  };
}

/** A book's guided sets: the closing one, and one per arc that has a file. */
/**
 * Every book's guided arcs, as chapter ranges by book slug: where the reader
 * reflects, for the chapters' reflected marks (book-progress-button).
 */
export function guidedArcRanges(): Record<
  string,
  Array<{ from: number; to: number }>
> {
  const out: Record<string, Array<{ from: number; to: number }>> = {};
  if (!existsSync(DIR)) return out;
  for (const b of getContent().books) {
    const arcs = bookReflectionSets(b.id, b.osis).arcs;
    if (arcs.length) out[b.id] = arcs.map(({ from, to }) => ({ from, to }));
  }
  return out;
}

export function bookReflectionSets(
  book: string,
  osis: string,
): { book?: GuidedSet; arcs: GuidedArc[] } {
  const dir = join(DIR, book);
  if (!existsSync(dir)) return { arcs: [] };
  const files = new Set(readdirSync(dir).filter((f) => f.endsWith(".json")));
  const info = getContent().books.find((b) => b.osis === osis);
  const arcs: GuidedArc[] = [];
  for (const a of info?.arcs ?? []) {
    if (!files.has(`${a.id}.json`)) continue;
    const span = parseRef(a.range)?.ranges[0];
    if (!span || span.start.book !== osis) continue;
    arcs.push({
      from: span.start.chapter,
      to: span.end.book === osis ? span.end.chapter : span.start.chapter,
      set: readSet(join(dir, `${a.id}.json`)),
    });
  }
  return {
    book: files.has("book.json") ? readSet(join(dir, "book.json")) : undefined,
    arcs,
  };
}
