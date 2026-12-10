import { redirect } from "next/navigation";
import { visibleBooks } from "@/lib/content/site-content";
import { prerenderFew } from "@/lib/prerender";

/** With Cache Components a dynamic route needs at least one param. */
export function generateStaticParams() {
  const books = visibleBooks();
  return books.length > 0
    ? prerenderFew(books.map((b) => ({ book: b.id })))
    : [{ book: "__none__" }];
}

/**
 * The opened book (the flip-through prologue) is retired (Rob, 2026-12-08:
 * "commit to the overview and drop the flip open prologue"): its address
 * goes to the book's page.
 */
export default async function Page({ params }: PageProps<"/read/[book]/open">) {
  redirect(`/read/${(await params).book}`);
}
