import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pathIndex } from "@/lib/content/paths";
import { presetPathIds, reviewPreset } from "@/lib/dev/review-presets";
import { safeTarget } from "@/lib/dev/review-state";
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
    <main className="mx-auto max-w-3xl space-y-(--space-4) px-4 py-10">
      <h1 className="type-headline-l">Review states</h1>
      {missing.length > 0 && (
        <p className="font-ui text-ink">
          Not in content/dev/review-states.json:{" "}
          <code>{missing.join(", ")}</code>
        </p>
      )}
      <p className="max-w-prose font-ui text-ink-muted">
        Each opens its page as that reader. Your own reading is set aside and
        comes back with Back to my own reading. Join names with commas to layer
        them in order.
      </p>
      <PresetList />
    </main>
  );
}
