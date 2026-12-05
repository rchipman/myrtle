import Link from "next/link";
import { Lockup } from "@/components/myrtle/brand";
import { ReadingSettings } from "@/components/myrtle/reading-settings";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import { NavLinks } from "./nav-links";
import { StoryRibbon } from "./story-ribbon";
import { CONTAINER } from "@/lib/ui";
import { cn } from "@/lib/cn";

export function SiteHeader() {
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
          <Lockup markSize={40} taglineClassName="max-sm:hidden" />
        </Link>
        <nav
          aria-label="Main"
          className="order-3 -mx-2 w-full overflow-x-auto [scrollbar-width:none] md:order-none md:mx-0 md:ml-auto md:w-auto"
        >
          <NavLinks />
        </nav>
        <div className="flex items-center gap-2 max-md:ml-auto">
          <ReadingSettings />
          <ThemeToggle />
        </div>
      </div>
      <StoryRibbon />
    </header>
  );
}
