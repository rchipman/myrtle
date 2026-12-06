import type { Metadata } from "next";
import { FocusBar } from "@/components/shell/focus-bar";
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
      <FocusBar
        leaveHref="/journey"
        leaveLabel="Leave the review: back to My Journey"
      >
        <p className="truncate type-ui-caption text-ink-muted">
          Review your cards
        </p>
      </FocusBar>
      <div className="mx-auto max-w-2xl">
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
    </div>
  );
}
