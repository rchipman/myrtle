/**
 * A path's front door, full screen like a game board: every session is a stop
 * on a winding road over the antique chart (PathJourney), with the reader's
 * level, title and XP in the corner (PathHud). A stop opens at 80% of the
 * cards of the one before; the sessions themselves stay reachable by link, so
 * nothing read is locked away. The Whole Story's is /path; every other
 * path's is /paths/<id>.
 */
import { AntiqueChart } from "@/components/myrtle/antique-chart";
import { FocusBar } from "@/components/shell/focus-bar";
import { getPortrait, portraitSrc } from "@/lib/art";
import { chartFor } from "@/lib/chart/chart";
import { pathStops } from "@/lib/content/path-stops";
import Link from "next/link";
import { visiblePaths, type VisiblePath } from "@/lib/content/paths";
import {
  journeyAwards,
  journeyCatalog,
  journeyStations,
} from "@/lib/content/site-content";
import { MAIN_PATH } from "@/lib/path-href";
import { PathHud } from "./path-hud";
import { PathJourney } from "./path-journey";

/** The chart behind the road: Egypt to Babylon, the Path's whole world. */
/** Wide, for the panorama behind the road: from Italy's heel to Persia. */
const PATH_CHART = { west: 10, east: 54, south: 24.5, north: 40 };

export function PathBoard({ path }: { path: VisiblePath }) {
  const stations = journeyStations();
  const avatars = Object.fromEntries(
    stations.flatMap((s) => {
      const p = getPortrait(s.portrait);
      return p ? [[s.id, portraitSrc(p.id, "bust")]] : [];
    }),
  );
  const main = path.id === MAIN_PATH;
  return (
    <div className="flex h-dvh flex-col">
      <FocusBar
        leaveHref={main ? "/" : "/paths"}
        leaveLabel={main ? "Leave the Path: back home" : "Back to every path"}
        wide
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-baseline gap-3">
            <h1 className="min-w-0 truncate type-ui-label text-ink">
              <span className="text-ink-muted">The Path · </span>
              {path.title}
            </h1>
            {visiblePaths().length > 1 && (
              <Link
                href="/paths"
                className="shrink-0 type-ui-caption text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink"
              >
                All paths
              </Link>
            )}
          </div>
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
        stops={pathStops(path.id)}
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
