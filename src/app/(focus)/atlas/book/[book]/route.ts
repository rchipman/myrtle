import { notFound } from "next/navigation";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { atlasBook } from "@/lib/atlas-book";

/** Every book's places and key events, built ahead as JSON (src/lib/atlas-book.ts). */
export function generateStaticParams() {
  return BOOKS.map((b) => ({ book: bookSlug(b) }));
}

export async function GET(
  _request: Request,
  { params }: RouteContext<"/atlas/book/[book]">,
) {
  const { book } = await params;
  const data = atlasBook(book);
  if (!data) notFound();
  return Response.json(data);
}
