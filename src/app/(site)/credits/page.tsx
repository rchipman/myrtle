import type { Metadata } from "next";
import { ComingSoon } from "@/components/shell/coming-soon";

export const metadata: Metadata = { title: "Credits" };

export default function Page() {
  return (
    <ComingSoon
      title="Credits"
      blurb="Every text, dataset, image and font we use, with its license."
      milestone="M7"
    />
  );
}
