import Link from "next/link";
import { Letterhead, MyrtleMarkSmall } from "@/components/myrtle/brand";
import { ReadingSettings } from "@/components/myrtle/reading-settings";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import type { JourneyData } from "@/lib/progress/hooks";
import { JourneyBadge } from "./journey-badge";
import { NavLinks } from "./nav-links";
import { StoryRibbon } from "./story-ribbon";
import { CONTAINER } from "@/lib/ui";
import { cn } from "@/lib/cn";

export function SiteHeader({ journey }: { journey: JourneyData }) {
  return (
    <header>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-surface-raised focus:px-3 focus:py-2 focus:font-ui focus:text-sm"
      >
        Skip to content
      </a>
      <div
        className={cn(
          CONTAINER,
          "flex flex-wrap items-center gap-x-6 gap-y-2 py-4",
        )}
      >
        <Link href="/" aria-label="Myrtle — home" className="rounded-md">
          <span className="inline-flex items-center gap-3">
            <MyrtleMarkSmall size={40} />
            {/* On phones the mark alone, which leaves room for My Journey. */}
            {/* Centred on the M itself, not the M and flower: the M sits about 3px below the 40px mark's middle. */}
            <Letterhead className="translate-y-[3px] max-md:hidden" />
          </span>
        </Link>
        <nav
          aria-label="Main"
          className="order-3 -mx-2 w-full overflow-x-auto [scrollbar-width:none] md:order-none md:mx-0 md:ml-auto md:w-auto"
        >
          <NavLinks
            journey={<JourneyBadge data={journey} className="max-md:hidden" />}
          />
        </nav>
        <div className="flex items-center gap-2 max-md:ml-auto">
          <JourneyBadge data={journey} compact className="md:hidden" />
          <ReadingSettings />
          <ThemeToggle />
        </div>
      </div>
      <StoryRibbon />
    </header>
  );
}
