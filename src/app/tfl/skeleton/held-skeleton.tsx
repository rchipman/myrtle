"use client";

import { useSearchParams } from "next/navigation";
import { skeletonFor } from "@/components/myrtle/nav-skeleton";

/** The skeleton NavSkeleton draws for ?path=, held. */
export function HeldSkeleton() {
  const path = useSearchParams().get("path") ?? "/";
  return (
    skeletonFor(path) ?? (
      <p className="p-6 type-ui-body">No skeleton is drawn for {path}.</p>
    )
  );
}
