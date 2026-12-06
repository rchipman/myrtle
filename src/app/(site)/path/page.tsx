import type { Metadata } from "next";
import Link from "next/link";
import { DraftTag } from "@/components/myrtle/draft-tag";
import { ChartFlourish } from "@/components/home/chart-flourish";
import { PathJourney } from "@/components/path/path-journey";
import { PathSummaryLine } from "@/components/path/path-overview";
import { pathStops } from "@/lib/content/path-stops";
import { visiblePath } from "@/lib/content/paths";

export const metadata: Metadata = { title: "The Path" };

/**
 * The guided path's front door: every session is a stop on a winding road
 * (PathJourney). A stop opens at 80% of the cards of the one before; the
 * sessions themselves stay reachable by link, so nothing read is locked away.
 */
export default function Page() {
  const path = visiblePath();
  if (!path)
    return (
      <section className="max-w-2xl pb-16">
        <h1 className="type-headline-l">The Path</h1>
        <p className="mt-(--space-3) type-lead text-ink-muted">
          Guided sessions through the whole story open soon. Until then, every
          book is open to read.
        </p>
        <p className="mt-(--space-5) type-ui-label">
          <Link
            href="/read"
            className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            Open the books
          </Link>
        </p>
      </section>
    );
  return (
    <div className="pb-16">
      <header className="max-w-2xl">
        <p className="flex items-center gap-2 type-ui-overline text-ink-muted">
          The Path {path.status === "draft" && <DraftTag />}
        </p>
        <h1 className="mt-(--space-1) type-headline-l">{path.title}</h1>
        <p className="mt-(--space-2) type-lead text-ink-muted">
          {path.summary}
        </p>
        <PathSummaryLine />
      </header>
      <div className="mt-(--space-6)">
        <PathJourney
          stops={pathStops()}
          chart={<ChartFlourish cover id="path-chart-sea" />}
        />
      </div>
      <p className="mt-(--space-7) max-w-2xl type-ui-caption text-ink-muted">
        Anything you read or collect elsewhere on Myrtle counts here too, so
        nothing needs doing twice.
      </p>
    </div>
  );
}
