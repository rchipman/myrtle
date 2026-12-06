import type { Metadata } from "next";
import Link from "next/link";
import { AntiqueChart } from "@/components/myrtle/antique-chart";
import { PathHud } from "@/components/path/path-hud";
import { PathJourney } from "@/components/path/path-journey";
import { FocusBar } from "@/components/shell/focus-bar";
import { getPortrait, portraitSrc } from "@/lib/art";
import { chartFor } from "@/lib/chart/chart";
import { pathStops } from "@/lib/content/path-stops";
import { visiblePath } from "@/lib/content/paths";
import {
  journeyAwards,
  journeyCatalog,
  journeyStations,
} from "@/lib/content/site-content";

export const metadata: Metadata = { title: "The Path" };

/** The chart behind the road: Egypt to Babylon, the Path's whole world. */
const PATH_CHART = { west: 24, east: 50, south: 24.5, north: 40 };

/**
 * The guided path's front door, full screen like a game board: every session
 * is a stop on a winding road over the antique chart (PathJourney), with the
 * reader's level, title and XP in the corner (PathHud). A stop opens at 80% of
 * the cards of the one before; the sessions themselves stay reachable by
 * link, so nothing read is locked away.
 */
export default function Page() {
  const path = visiblePath();
  if (!path)
    return (
      <>
        <FocusBar leaveHref="/" leaveLabel="Leave the Path: back home" />
        <section className="mx-auto max-w-2xl py-16">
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
      </>
    );

  const stations = journeyStations();
  const avatars = Object.fromEntries(
    stations.flatMap((s) => {
      const p = getPortrait(s.portrait);
      return p ? [[s.id, portraitSrc(p.id, "bust")]] : [];
    }),
  );
  return (
    <div className="flex h-dvh flex-col">
      <FocusBar leaveHref="/" leaveLabel="Leave the Path: back home" wide>
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0 truncate type-ui-label text-ink">
            <span className="text-ink-muted">The Path · </span>
            {path.title}
          </h1>
          <PathHud
            data={{
              catalog: journeyCatalog(),
              stations,
              awards: journeyAwards(),
            }}
            avatars={avatars}
          />
        </div>
      </FocusBar>
      <PathJourney
        stops={pathStops()}
        chart={
          <AntiqueChart
            chart={chartFor(PATH_CHART)}
            id="path-chart-sea"
            cover
            rose={[33.3, 33.2]}
          />
        }
      />
    </div>
  );
}
