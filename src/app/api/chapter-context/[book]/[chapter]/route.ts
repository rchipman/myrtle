/**
 * The mini reader's "In this chapter" (src/lib/content/mini-context.ts):
 * /api/chapter-context/jonah/1. 404 for a chapter that isn't there.
 */
import { bookFromSlug } from "@/lib/bible/bible-href";
import { miniContext } from "@/lib/content/mini-context";

export function generateStaticParams() {
  return [{ book: "jonah", chapter: "1" }];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ book: string; chapter: string }> },
) {
  const { book: slug, chapter: ch } = await params;
  const book = bookFromSlug(slug);
  const chapter = Number(ch);
  if (
    !book ||
    !Number.isInteger(chapter) ||
    chapter < 1 ||
    chapter > book.chapters
  )
    return new Response("Not found", { status: 404 });
  return Response.json(await miniContext(book.osis, chapter));
}
