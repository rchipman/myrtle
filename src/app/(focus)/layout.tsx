import { DepthDefaults } from "@/components/path/depth-defaults";
import { PathProvider } from "@/components/path/path-context";
import { Celebrations } from "@/components/progress/celebration";
import { JourneyDataProvider } from "@/components/shell/journey-badge";
import { pathIndex } from "@/lib/content/paths";
import {
  cardTitles,
  journeyAwards,
  journeyBookEras,
  journeyCatalog,
  journeyStations,
} from "@/lib/content/site-content";

/**
 * Focus mode: a Path session or a milestone review fills the screen, with no
 * site header, story ribbon, footer or Continue pill. Each page brings its own
 * top bar (leave, progress, reading settings), so nothing pulls the reader
 * away from the one thing on screen.
 */
export default function FocusLayout({ children }: LayoutProps<"/">) {
  const journey = {
    catalog: journeyCatalog(),
    stations: journeyStations(),
    awards: journeyAwards(),
    bookEras: journeyBookEras(),
    cardTitles: cardTitles(),
  };
  return (
    <PathProvider path={pathIndex()}>
      <JourneyDataProvider data={journey}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-surface-raised focus:px-3 focus:py-2 focus:font-ui focus:text-sm"
        >
          Skip to content
        </a>
        <main id="main" className="min-h-dvh px-6 md:px-12">
          {children}
        </main>
        <DepthDefaults />
        <Celebrations data={journey} />
      </JourneyDataProvider>
    </PathProvider>
  );
}
