import { FlowSkeleton } from "@/components/myrtle/skeletons";

/** Shown at once on a link to this page, until it arrives (docs/plans/loading-skeletons.md). */
export default function Loading() {
  return (
    <div className="mt-16 min-h-dvh">
      <FlowSkeleton label="your review" />
    </div>
  );
}
