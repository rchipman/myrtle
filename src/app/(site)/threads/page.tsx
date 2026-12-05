import type { Metadata } from "next";
import { ComingSoon } from "@/components/shell/coming-soon";

export const metadata: Metadata = { title: "Threads" };

export default function Page() {
  return (
    <ComingSoon
      title="Threads"
      blurb="Follow one person, theme or place through the whole Bible."
      milestone="M3"
    />
  );
}
