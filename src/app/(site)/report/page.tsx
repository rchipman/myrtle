import type { Metadata } from "next";
import { ComingSoon } from "@/components/shell/coming-soon";

export const metadata: Metadata = { title: "Report a problem" };

export default function Page() {
  return (
    <ComingSoon
      title="Report a problem"
      blurb="Spotted a mistake, a missing source, or something that doesn't work? Reporting opens once the project is public."
      milestone="launch"
    />
  );
}
