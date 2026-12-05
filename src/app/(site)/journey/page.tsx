import type { Metadata } from "next";
import { ComingSoon } from "@/components/shell/coming-soon";

export const metadata: Metadata = { title: "My Journey" };

export default function Page() {
  return (
    <ComingSoon
      title="My Journey"
      blurb="Your stations on the great journey, your awards and your collection."
      milestone="M2"
    />
  );
}
