import { ContinuePill } from "@/components/path/continue-pill";
import { DepthDefaults } from "@/components/path/depth-defaults";
import { PathProvider } from "@/components/path/path-context";
import { Celebrations } from "@/components/progress/celebration";
import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";
import { pathIndex } from "@/lib/content/paths";
import {
  cardTitles,
  journeyAwards,
  journeyBookEras,
  journeyCatalog,
  journeyStations,
} from "@/lib/content/site-content";
import { CONTAINER } from "@/lib/ui";
import { cn } from "@/lib/cn";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  const journey = {
    catalog: journeyCatalog(),
    stations: journeyStations(),
    awards: journeyAwards(),
    bookEras: journeyBookEras(),
    cardTitles: cardTitles(),
  };
  return (
    <PathProvider path={pathIndex()}>
      <SiteHeader journey={journey} />
      {/* overflow-x: clip lets the hero chart bleed past the gutter without a scrollbar. */}
      <div className="overflow-x-clip">
        <main
          id="main"
          className={cn(CONTAINER, "pt-(--space-6) lg:pt-(--space-7)")}
        >
          {children}
        </main>
        {/* Sticky, not fixed (Rob, 2026-12-08): it floats at the foot of the
            screen and comes to rest in its own gutter between the page's last
            line and the footer, covering neither (Rob, 2026-12-09). With no
            pill the rail is empty and its margin folds into the footer's. The rail
            spans the page, so only the pill takes clicks. */}
        <div className="pointer-events-none sticky bottom-(--space-4) z-40 mt-(--space-6) px-(--space-4) print:hidden *:pointer-events-auto">
          <ContinuePill />
        </div>
        <SiteFooter />
      </div>
      <DepthDefaults />
      <Celebrations data={journey} />
    </PathProvider>
  );
}
