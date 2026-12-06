import type { Metadata } from "next";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import {
  cardFaces,
  cardTitles,
  journeyAwards,
  journeyCatalog,
  journeyStations,
} from "@/lib/content/site-content";
import { MilestoneReview } from "./review-flow";

export const metadata: Metadata = {
  title: "Review your cards",
  robots: { index: false },
};

/**
 * A static shell: every reader gets the same card faces, and the browser picks
 * the waiting milestone and draws the sitting from their own progress.
 */
export default function Page() {
  return (
    <div className="pb-16">
      <Breadcrumb
        items={[{ label: "My Journey", href: "/journey" }, { label: "Review" }]}
      />
      <MilestoneReview
        faces={cardFaces()}
        data={{
          catalog: journeyCatalog(),
          stations: journeyStations(),
          awards: journeyAwards(),
          cardTitles: cardTitles(),
        }}
      />
    </div>
  );
}
