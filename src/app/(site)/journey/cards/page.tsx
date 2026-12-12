import type { Metadata } from "next";
import { eraSketchSrc } from "@/components/myrtle/era-sketch";
import { type CardBackView, cardBack } from "@/lib/content/card-back";
import { visibleBeyondIdeas, visibleBooks } from "@/lib/content/site-content";
import type { EraId } from "@/lib/story";
import { journeyProps } from "../journey-props";
import { JourneyView } from "../journey-view";

export const metadata: Metadata = { title: "Cards · My Journey" };

export default function Page() {
  // each book's card back, for its face-down deck
  const cardBacks: Record<string, CardBackView> = Object.fromEntries(
    visibleBooks().map((b) => [b.id, cardBack(b.id)]),
  );
  // The Beyond eras have no painting yet: their era's sketch, and with no
  // era of their own the flower takes the diamond (and they shelve apart).
  for (const { era } of visibleBeyondIdeas())
    cardBacks[era.id] ??= {
      book: era.id,
      name: era.title,
      glass: "smoke",
      painting: {
        src: eraSketchSrc(era.story as EraId),
        focus: [50, 50],
      },
      cast: [],
    };
  return (
    <JourneyView {...journeyProps()} cardBacks={cardBacks} section="cards" />
  );
}
