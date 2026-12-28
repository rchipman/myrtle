/**
 * The whole glossary, for its search box: a letter's page holds only that
 * letter's entries, so GlossaryBrowser fetches the rest when a reader goes to
 * search (seo-glossary-split). Prerendered at build time.
 */
import { glossaryCards } from "@/lib/glossary";

export async function GET() {
  return Response.json(glossaryCards());
}
