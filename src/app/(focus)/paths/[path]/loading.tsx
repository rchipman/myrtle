import { ArticleSkeleton } from "@/components/myrtle/skeletons";

/** Shown at once on a link to this page, until it arrives (docs/plans/loading-skeletons.md). */
export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl pt-16">
      <ArticleSkeleton label="the path" />
    </div>
  );
}
