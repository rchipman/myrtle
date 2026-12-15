import { notFound } from "next/navigation";
import { chapterScenes, inside } from "@/lib/content/chapter-scenes";
import { BOOKS } from "@/lib/bible/books";
import verseIndex from "../../../../../../data/bible/bsb/index.json";
import type { BoardScene } from "../board";

/**
 * The painted scenes of one book's chapters, for the sound bed picker (Rob,
 * 2026-12-11: "and maybe the scenes? that could go in sound bed picker"):
 * each stretch's painting, and whether it was set by hand in
 * data/atlas/interiors.json or comes from the place a verse names. Asked
 * per book, as the whole Bible takes minutes to work out. Dev only.
 */
const VERSES = verseIndex.chapters as Record<string, number[]>;
const memo = new Map<string, Record<string, BoardScene[]>>();

export function GET(request: Request) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const osis = new URL(request.url).searchParams.get("book") ?? "";
  if (!BOOKS.some((b) => b.osis === osis)) notFound();
  let out = memo.get(osis);
  if (!out) {
    out = {};
    (VERSES[osis] ?? []).forEach((verses, i) => {
      const ch = i + 1;
      const rooms = inside(osis, ch);
      const runs = chapterScenes(osis, ch, verses);
      out![`${osis} ${ch}`] = runs.map((r, j) => ({
        from: r.from,
        to: (runs[j + 1]?.from ?? verses + 1) - 1,
        band: r.band,
        hand: rooms.some((x) => x.from <= r.from && r.from <= x.to),
      }));
    });
    memo.set(osis, out);
  }
  return Response.json(out);
}
