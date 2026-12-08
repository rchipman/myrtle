/**
 * One chapter's verse text as { verse: text }, for pages that show the
 * reader's own marks (My Journey's Notes and highlights): the marks live in
 * the browser, the text on the server. /api/verses/bsb/gen/1.
 */
import { bookFromSlug } from "@/lib/bible/bible-href";
import { getChapter } from "@/lib/bible/text";

export function generateStaticParams() {
  return [{ tr: "bsb", book: "gen", chapter: "1" }];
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
  const data = getChapter(tr === "bsb" ? "BSB" : "KJV", book.osis, chapter);
  return Response.json(
    Object.fromEntries(
      data.verses.filter((v) => !v.omitted).map((v) => [v.v, v.text]),
    ),
  );
}
