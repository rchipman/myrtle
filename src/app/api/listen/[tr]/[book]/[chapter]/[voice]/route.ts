/**
 * A chapter's reading in the voice the listener picked (narrators.ts): its
 * timings, for the read-along player to swap in. /api/listen/bsb/jonah/1/sophia.
 * Where that voice has no timed reading of the chapter, the version's own
 * reader (or its stand-in) comes back instead. 404 when the chapter has no
 * reading at all.
 */
import { bookFromSlug } from "@/lib/bible/bible-href";
import { chapterAudio } from "@/lib/content/chapter-audio";

export function generateStaticParams() {
  return [{ tr: "bsb", book: "jonah", chapter: "1", voice: "souer" }];
}

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{
      tr: string;
      book: string;
      chapter: string;
      voice: string;
    }>;
  },
) {
  const { tr, book: slug, chapter: ch, voice } = await params;
  const book = bookFromSlug(slug);
  const chapter = Number(ch);
  const version = tr === "kjv" ? "KJV" : tr === "bsb" ? "BSB" : undefined;
  const audio =
    version &&
    book &&
    Number.isInteger(chapter) &&
    chapter >= 1 &&
    chapter <= book.chapters &&
    chapterAudio(book.osis, chapter, version, voice);
  if (!version || !book || !audio)
    return new Response("Not found", { status: 404 });
  return Response.json(audio);
}
