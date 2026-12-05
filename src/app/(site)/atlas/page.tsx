import type { Metadata } from "next";
import { ComingSoon } from "@/components/shell/coming-soon";

export const metadata: Metadata = { title: "Atlas" };

export default function Page() {
  return (
    <ComingSoon
      title="Atlas"
      blurb="The whole story on a map, moving through time, with every place's certainty shown."
      milestone="M3"
    />
  );
}
