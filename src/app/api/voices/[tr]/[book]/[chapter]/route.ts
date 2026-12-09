/**
 * Who says what in a chapter, for the mini reader: each verse's speech as
 * [start, end) offsets into its text, and the speakers it names. The
 * Atlas's watch mode shows the one speaking beside the verse.
 * /api/voices/bsb/jonah/1.
 */
import { bookFromSlug } from "@/lib/bible/bible-href";
import { chapterVoices } from "@/lib/content/bible-chapter";
import type { MiniVoices } from "@/lib/mini-reader";

export function generateStaticParams() {
  return [{ tr: "bsb", book: "jonah", chapter: "1" }];
}

export async function GET(
  _request: Request,
  {
    params,
  }: { params: Promise<{ tr: string; book: string; chapter: string }> },
) {
  const { tr, book: slug, chapter: ch } = await params;
  const book = bookFromSlug(slug);
  const chapter = Number(ch);
  if (
    (tr !== "bsb" && tr !== "kjv") ||
    !book ||
    !Number.isInteger(chapter) ||
    chapter < 1 ||
    chapter > book.chapters
  )
    return new Response("Not found", { status: 404 });
  const out: MiniVoices = chapterVoices(
    tr === "bsb" ? "BSB" : "KJV",
    book.osis,
    chapter,
  );
  return Response.json(out);
}
