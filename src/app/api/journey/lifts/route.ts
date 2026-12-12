/**
 * What the big award celebrations need beyond the journey data: each book's
 * card back (a finished deck lifts on it) and the paths' titles (a finished
 * passport). Prerendered; fetched once per tab, only when one is due.
 */
import { cardBack, type CardBackView } from "@/lib/content/card-back";
import { visibleBooks } from "@/lib/content/site-content";
import { visiblePaths } from "@/lib/content/paths";

export type LiftData = {
  backs: Record<string, CardBackView>;
  paths: Record<string, string>;
};

export async function GET() {
  const data: LiftData = {
    backs: Object.fromEntries(
      visibleBooks().map((b) => [b.id, cardBack(b.id)]),
    ),
    paths: Object.fromEntries(visiblePaths().map((p) => [p.id, p.title])),
  };
  return Response.json(data);
}
