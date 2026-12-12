/**
 * One book's deck: its card back and each card's verse audio and other
 * translation (lib/content/card-deck). Prerendered; /api/cards/ruth.
 */
import { deckBooks, deckView } from "@/lib/content/card-deck";

export function generateStaticParams() {
  return deckBooks().map((book) => ({ book }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ book: string }> },
) {
  const view = deckView((await params).book);
  return view
    ? Response.json(view)
    : new Response("Not found", { status: 404 });
}
