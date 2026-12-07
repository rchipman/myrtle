import type { Metadata } from "next";
import { AtlasMap } from "@/components/atlas/atlas-map";
import { atlasJourneys, atlasMoments, atlasPlaces } from "@/lib/atlas";
import {
  cardTitles,
  journeyAwards,
  journeyCatalog,
  journeyStations,
} from "@/lib/content/site-content";

export const metadata: Metadata = {
  title: "Atlas",
  description:
    "Where the stories happened: the places in the books so far on a map, through the eras of the story.",
};

/**
 * The Atlas: the places from the books on a map that fills the screen (focus
 * mode: no site header), with how sure each location is, the story's eras
 * docked along the bottom (each with its own moments where it has them), and
 * journeys drawn through their stops. Path sessions link in with ?era= and
 * ?focus=.
 */
export default function Page() {
  return (
    <AtlasMap
      places={atlasPlaces()}
      journeys={atlasJourneys()}
      moments={atlasMoments()}
      progress={{
        catalog: journeyCatalog(),
        stations: journeyStations(),
        awards: journeyAwards(),
        cardTitles: cardTitles(),
      }}
    />
  );
}
