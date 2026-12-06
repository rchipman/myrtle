import type { Metadata } from "next";
import { AtlasMap } from "@/components/atlas/atlas-map";
import { atlasJourneys, atlasPlaces } from "@/lib/atlas";

export const metadata: Metadata = {
  title: "Atlas",
  description:
    "The places in the books so far on a map, each marked with how sure its location is.",
};

/**
 * The Atlas: the places from the books on a real map, with how sure each
 * location is, a timeline of the story's eras, and journeys drawn through
 * their stops. Path sessions link in with ?era= and ?focus=.
 */
export default function Page() {
  return (
    <>
      <header className="mb-(--space-4) max-w-2xl">
        <h1 className="font-display text-4xl text-ink md:text-5xl">Atlas</h1>
        <p className="mt-(--space-2) type-lead text-ink-muted">
          Where the stories happened. Choose a place to see what happened there
          and where to read about it, or follow a journey.
        </p>
      </header>
      <AtlasMap places={atlasPlaces()} journeys={atlasJourneys()} />
    </>
  );
}
