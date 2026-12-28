import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import { GlossaryLetterPage } from "@/components/myrtle/glossary-letter-page";

export const metadata: Metadata = {
  title: "Bible glossary: people, places and terms",
  ...canonical("/glossary"),
  description:
    "Every person, place, object and idea in Myrtle, and the old measures, money, times and customs, from A to Z.",
};

/**
 * The glossary: everyone and everything Myrtle names, A to Z, searchable, a
 * page per letter. This is A; /glossary/[key] draws the rest. An old link to
 * an entry here (/glossary#person-noah) is sent on to its letter.
 */
export default function Page() {
  return <GlossaryLetterPage letter="A" />;
}
