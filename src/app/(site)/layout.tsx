import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";
import { MapBand } from "@/components/myrtle/map-band";
import { CONTAINER } from "@/lib/ui";
import { cn } from "@/lib/cn";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      {/* The map starts below the nav and the story ribbon. */}
      <div className="relative isolate">
        <MapBand />
        <main
          id="main"
          className={cn(CONTAINER, "pt-(--space-6) lg:pt-(--space-7)")}
        >
          {children}
        </main>
        <SiteFooter />
      </div>
    </>
  );
}
