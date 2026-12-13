import { IndexSkeleton } from "@/components/myrtle/skeletons";

/** Shown at once on a link to this page, until it arrives (docs/plans/loading-skeletons.md). */
export default function Loading() {
  return <IndexSkeleton label="the deep dives" variant="grid" />;
}
