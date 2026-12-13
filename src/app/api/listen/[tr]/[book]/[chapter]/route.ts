/**
 * A chapter's reading for the mini reader (src/lib/mini-reader.ts): its
 * timings, its name and address, and the chapter after it.
 * /api/listen/bsb/jonah/1. 404 when the chapter has no reading.
 */
import { BOOK_BY_OSIS } from "@/lib/bible/books";
import { bibleHref, bookFromSlug, neighbours } from "@/lib/bible/bible-href";
import { chapterAudio } from "@/lib/content/chapter-audio";
import { chapterBeds } from "@/lib/content/sound-beds";
import { hardNote } from "@/lib/content/site-content";
import type { MiniChapter } from "@/lib/mini-reader";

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
  const version = tr === "kjv" ? "KJV" : tr === "bsb" ? "BSB" : undefined;
  const audio =
    version &&
    book &&
    Number.isInteger(chapter) &&
    chapter >= 1 &&
    chapter <= book.chapters &&
    chapterAudio(book.osis, chapter, version);
  if (!version || !book || !audio)
    return new Response("Not found", { status: 404 });
  const after = neighbours(book.osis, chapter).next;
  const hard = hardNote(book.osis, chapter);
  const body: MiniChapter = {
    version,
    book: book.osis.toLowerCase(),
    chapter,
    label: `${book.name} ${chapter}`,
    href: bibleHref(book.osis, chapter),
    audio,
    beds: chapterBeds(book.osis, chapter).beds,
    next: after && {
      href: bibleHref(after.osis, after.chapter),
      label: `${BOOK_BY_OSIS.get(after.osis)!.name} ${after.chapter}`,
    },
    ...(hard && { hard }),
  };
  return Response.json(body);
}
