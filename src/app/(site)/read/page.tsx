import type { Metadata } from "next";
import { ComingSoon } from "@/components/shell/coming-soon";

export const metadata: Metadata = { title: "Read" };

export default function Page() {
  return (
    <ComingSoon
      title="Read"
      blurb="The book shelf: every book of the Bible, its arcs and its big ideas, boiled down."
      milestone="M2"
    />
  );
}
