/**
 * One book's continue-card data for the home page (lib/content/home-continue).
 * Prerendered; /api/home-continue/genesis.
 */
import {
  homeContinueBook,
  homeContinueSlugs,
} from "@/lib/content/home-continue";

export function generateStaticParams() {
  return homeContinueSlugs().map((book) => ({ book }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ book: string }> },
) {
  const view = homeContinueBook((await params).book);
  return view
    ? Response.json(view)
    : new Response("Not found", { status: 404 });
}
