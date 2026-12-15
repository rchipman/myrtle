import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lockup } from "@/components/myrtle/brand";
import Link from "@/components/myrtle/link";
import { pathIndex } from "@/lib/content/paths";
import {
  presetPathIds,
  reviewPreset,
  safeTarget,
} from "@/lib/dev/review-presets";
import type { PathInfo } from "@/lib/progress/path";
import { ApplyReviewState } from "./apply";
import { PresetList } from "./preset-list";

export const metadata: Metadata = {
  title: "Review state",
  robots: { index: false },
};

/**
 * Opens a page in the reader state a review needs (review-state-presets;
 * Rob, 2026-12-14): /tfl/state?preset=<name>[,<name>...]&to=<path>. The
 * reader's own progress and settings are set aside first and come back with
 * "Back to my own reading" in the bar every page then shows. With no preset,
 * the list. Dev only: a page.dev.tsx, absent from a production build.
 */
export const instant = false;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string; to?: string }>;
}) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const q = await searchParams;
  const names = (q.preset ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const missing = names.filter((n) => !reviewPreset(n));
  if (names.length && !missing.length) {
    const presets = names.map((n) => reviewPreset(n)!);
    const paths = presetPathIds(presets)
      .map((id) => pathIndex(id))
      .filter((p): p is PathInfo => p !== null);
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <ApplyReviewState
          presets={presets}
          paths={paths}
          to={safeTarget(q.to)}
        />
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <header className="mb-8 border-b border-rule pb-8">
        <Lockup letterheadClassName="max-md:hidden" />
        <h1 className="mt-6 font-reading text-4xl font-medium">
          Review states
        </h1>
        <p className="mt-2 max-w-prose font-ui text-sm text-ink-muted">
          Each opens its page as that reader. Your own reading is set aside
          until you tap “Back to my own reading” in the bar at the top. Join
          names with commas to layer them in order.
        </p>
        <p className="mt-2 font-ui text-sm">
          <Link
            href="/tfl/design-system#review-states"
            className="text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            ← Design system
          </Link>
        </p>
      </header>
      {missing.length > 0 && (
        <p role="alert" className="mb-(--space-4) font-ui text-ink">
          Not in content/dev/review-states.json: {missing.join(", ")}
        </p>
      )}
      <PresetList />
    </main>
  );
}
