import type { Metadata } from "next";
import { journeyProps } from "./journey-props";
import { JourneyView } from "./journey-view";

export const metadata: Metadata = { title: "My Journey" };

/** The hub: who you are, your newest cards, one row per part of the journey. */
export default function Page() {
  return <JourneyView {...journeyProps()} />;
}
