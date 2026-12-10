import type { Metadata } from "next";
import { LostPage } from "@/components/shell/lost-page";
import { CONTAINER } from "@/lib/ui";

export const metadata: Metadata = { title: "Page not found" };

/** Any address that matches no route. It sits outside the site layout, so it
    stands alone: the buttons are the way back in. */
export default function NotFound() {
  return (
    <main id="main" className={CONTAINER}>
      <LostPage />
    </main>
  );
}
