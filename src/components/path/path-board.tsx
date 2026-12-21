/**
 * A path's front door, full screen like a game board: every session is a stop
 * on a winding road over the antique chart (PathJourney), with the reader's
 * level, title and XP in the corner (the shared My Journey badge). A stop opens at 80% of the
 * cards of the one before; the sessions themselves stay reachable by link, so
 * nothing read is locked away. The Whole Story's is /path; every other
 * path's is /paths/<id>.
 */
import { PathPassportButton } from "./path-passport-button";
import { AntiqueChart } from "@/components/myrtle/antique-chart";
import { FocusBar } from "@/components/shell/focus-bar";
import { chartFor } from "@/lib/chart/chart";
import { pathStops } from "@/lib/content/path-stops";
import Link from "@/components/myrtle/link";
import { pathIndex, visiblePaths, type VisiblePath } from "@/lib/content/paths";
import { MAIN_PATH } from "@/lib/path-href";
import { PathJourney } from "./path-journey";
import {
  journeyAwards,
  journeyCatalog,
  journeyStations,
} from "@/lib/content/site-content";
import { PathTestLink } from "./path-test-link";
import { PathRewardsLine } from "./path-rewards";
import { pathRewards } from "@/lib/content/path-rewards";
import { pathNarrated } from "@/lib/content/stop-narration";

/** The chart behind the road: Egypt to Babylon, the Path's whole world. */
/** Wide, for the panorama behind the road: from Italy's heel to Persia. */
const PATH_CHART = { west: 10, east: 54, south: 24.5, north: 40 };

export function PathBoard({ path }: { path: VisiblePath }) {
  const main = path.id === MAIN_PATH;
  const info = pathIndex(path.id);
  return (
    <div className="flex h-dvh flex-col">
      <FocusBar
        leaveHref={main ? "/" : "/paths"}
        leaveLabel={main ? "Leave the Path: back home" : "Back to every path"}
        wide
        // the path's tiny passport, where a step keeps it (Rob, 2026-12-13)
        corner={<PathPassportButton />}
      >
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 items-baseline gap-3">
            <h1 className="min-w-0 truncate type-ui-label text-ink">
              <span className="text-ink-muted">The Path · </span>
              {path.title}
            </h1>
            {visiblePaths().length > 1 && (
              <Link
                href="/paths"
                className="shrink-0 type-ui-caption text-ink-muted link-underline hover:text-ink"
              >
                All paths
              </Link>
            )}
          </div>
          {info && <PathTestLink path={info} />}
        </div>
      </FocusBar>
      <PathRewardsLine rewards={pathRewards(path.id)} />
      <PathJourney
        journey={{
          catalog: journeyCatalog(),
          stations: journeyStations(),
          awards: journeyAwards(),
        }}
        stops={pathStops(path.id)}
        narrated={pathNarrated(path)}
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
