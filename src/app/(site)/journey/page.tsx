import type { Metadata } from "next";
import { type CardBackView, cardBack } from "@/lib/content/card-back";
import { visibleBooks } from "@/lib/content/site-content";
import { journeyProps } from "./journey-props";
import { JourneyView } from "./journey-view";

export const metadata: Metadata = { title: "My Journey" };

/** The hub: who you are, your three collections, one row per part of the journey. */
export default function Page() {
  // each book's card back, for the decks in the hub's Cards fan
  const cardBacks: Record<string, CardBackView> = Object.fromEntries(
    visibleBooks().map((b) => [b.id, cardBack(b.id)]),
  );
  return <JourneyView {...journeyProps()} cardBacks={cardBacks} />;
}
