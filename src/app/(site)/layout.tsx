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
        <SiteFooter />
      </div>
      <ContinuePill />
      <DepthDefaults />
      <Celebrations data={journey} />
    </PathProvider>
  );
}
