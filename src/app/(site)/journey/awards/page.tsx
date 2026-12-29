import type { Metadata } from "next";
import { cardBack } from "@/lib/content/card-back";
import { visibleBooks } from "@/lib/content/site-content";
import { journeyProps } from "../journey-props";
import { JourneyView } from "../journey-view";

export const metadata: Metadata = { title: "Awards · My Journey" };

export default function Page() {
  // each book's card back, for the Decks panel's fans
  const cardBacks = Object.fromEntries(
    visibleBooks().map((b) => [b.id, cardBack(b.id)]),
  );
  return (
    <JourneyView {...journeyProps()} section="awards" cardBacks={cardBacks} />
  );
}
