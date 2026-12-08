import type { Metadata } from "next";
import { journeyProps } from "../journey-props";
import { JourneyView } from "../journey-view";

export const metadata: Metadata = { title: "Review now · My Journey" };

export default function Page() {
  return <JourneyView {...journeyProps()} section="due" />;
}
