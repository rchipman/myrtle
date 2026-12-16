/**
 * The journey data the header badge and celebrations need (the catalog,
 * stations, awards, card titles and book eras), fetched once per tab by
 * useJourneyData. Prerendered at build time. It used to ride in every page's
 * payload from the layouts, about 460 KB on each of ~2,900 pages (the site
 * audit, 2026-12-09).
 */
import {
  cardTitles,
  journeyAwards,
  journeyBookEras,
  journeyCatalog,
  journeyStations,
} from "@/lib/content/site-content";
import { guidedArcRanges } from "@/lib/content/reflection-sets";
import type { JourneyData } from "@/lib/progress/hooks";

export async function GET() {
  const data: JourneyData = {
    catalog: journeyCatalog(),
    stations: journeyStations(),
    awards: journeyAwards(),
    bookEras: journeyBookEras(),
    cardTitles: cardTitles(),
    reflectArcs: guidedArcRanges(),
  };
  return Response.json(data);
}
