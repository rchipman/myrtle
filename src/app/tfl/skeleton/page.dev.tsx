import type { Metadata } from "next";
import { Suspense } from "react";
import { HeldSkeleton } from "./held-skeleton";

export const metadata: Metadata = {
  title: "Skeleton",
  robots: { index: false },
};

/**
 * A page's loading skeleton held on screen, /tfl/skeleton?path=/path/x, as
 * NavSkeleton draws it while a followed link loads: the real wait lasts a
 * moment, too short for a design review or a tour to see
 * (path-stop-skeleton). Dev only.
 */
export default function Page() {
  return (
    <Suspense>
      <HeldSkeleton />
    </Suspense>
  );
}
