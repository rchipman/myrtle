import type { Metadata } from "next";
import { LostPage } from "@/components/shell/lost-page";

export const metadata: Metadata = { title: "Page not found" };

/** notFound() inside the site: shown with the header and footer. */
export default function NotFound() {
  return <LostPage />;
}
