import { JourneySkeleton } from "@/components/myrtle/skeletons";

/** Shown at once on a link to this page, until it arrives (docs/plans/loading-skeletons.md). */
export default function Loading() {
  return (
    <div className="mt-8 min-h-dvh">
      <JourneySkeleton label="your journey" variant="shelf" />
    </div>
  );
}
