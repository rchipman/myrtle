import { ArticleSkeleton } from "@/components/myrtle/skeletons";

/** Shown at once on a link to this page, until it arrives (docs/plans/loading-skeletons.md). */
export default function Loading() {
  return <ArticleSkeleton label="the deep dive" />;
}
