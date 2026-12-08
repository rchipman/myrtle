import type { Metadata } from "next";
import { journeyProps } from "../journey-props";
import { JourneyView } from "../journey-view";

export const metadata: Metadata = {
  title: "Notes and highlights · My Journey",
};

export default function Page() {
  return <JourneyView {...journeyProps()} section="marks" />;
}
