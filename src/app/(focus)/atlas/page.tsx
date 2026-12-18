import type { Metadata } from "next";
import { AtlasMap } from "@/components/atlas/atlas-map";
import {
  atlasJourneys,
  atlasMoments,
  atlasPlacesLite,
  atlasPowers,
  atlasSketches,
  atlasWorldEventsLite,
} from "@/lib/atlas";

export const metadata: Metadata = {
  title: "Bible atlas: maps of the places in the Bible",
  description:
    "An interactive map of the Bible: the places in each book, followed through the eras of the story, with the people and events set at each one.",
  // Every ?book=&chapter=&at= link is the same map in another state: one page
  // for search engines, not thousands (Search Console, 2026-12-14).
  alternates: { canonical: "/atlas" },
};

/**
 * The Atlas: the places from the books on a map that fills the screen (focus
 * mode: no site header), with how sure each location is, the story's eras
 * docked along the bottom (each with its own moments where it has them), and
 * journeys drawn through their stops. Path sessions link in with ?era= and
 * ?focus=.
 *
 * The cards' longer data (ideas, pictures, sources) is not in the page: the
 * map fetches it from /atlas/details once it has started.
 */
export default function Page() {
  return (
    <AtlasMap
      places={atlasPlacesLite()}
      journeys={atlasJourneys()}
      moments={atlasMoments()}
      events={atlasWorldEventsLite()}
      powers={atlasPowers()}
      sketches={atlasSketches()}
    />
  );
}
