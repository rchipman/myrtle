import { MapSkeleton } from "@/components/myrtle/skeletons";

/** Shown at once on a link to this page, until it arrives (docs/plans/loading-skeletons.md). */
export default function Loading() {
  return (
    <div className="fixed inset-0 bg-map-land">
      <MapSkeleton
        label="the atlas"
        className="h-full p-4 [&>div:last-child]:h-[calc(100%-3rem)] [&>div:last-child]:aspect-auto"
      />
    </div>
  );
}
