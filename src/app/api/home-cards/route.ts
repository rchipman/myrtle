/**
 * The home page's "Did you know" carousel: every visible fact and the
 * well-known verses, fetched by the card after it loads. Prerendered at build
 * time. They used to ride in the home page itself, about 190 KB of its HTML
 * (the site audit, 2026-12-11; moved 2026-12-14).
 */
import type { HomeCards } from "@/components/home/did-you-know-card";
import {
  factView,
  verseViews,
  visibleFacts,
} from "@/lib/content/site-content";

export async function GET() {
  const data: HomeCards = {
    facts: visibleFacts().map(factView),
    verses: verseViews(),
  };
  return Response.json(data);
}
