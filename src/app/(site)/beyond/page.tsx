import type { Metadata } from "next";
import { ComingSoon } from "@/components/shell/coming-soon";

export const metadata: Metadata = { title: "Beyond" };

export default function Page() {
  return (
    <ComingSoon
      title="Beyond"
      blurb="The world around the Bible, the church after it, and the art and music it inspired."
      milestone="M5"
    />
  );
}
