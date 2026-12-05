import Link from "next/link";
import { Lockup } from "@/components/myrtle/brand";
import { ReadingSettings } from "@/components/myrtle/reading-settings";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import { NavLinks } from "./nav-links";
import { StoryRibbon } from "./story-ribbon";

export function SiteHeader() {
  return (
    <header>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-surface-raised focus:px-3 focus:py-2 focus:font-sans focus:text-sm"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-4 sm:px-8">
        <Link href="/" aria-label="Myrtle — home" className="rounded-md">
          <Lockup markSize={40} taglineClassName="max-sm:hidden" />
        </Link>
        <nav
          aria-label="Main"
          className="order-3 w-full overflow-x-auto md:order-none md:w-auto"
        >
          <NavLinks />
        </nav>
        <div className="flex items-center gap-2">
          <ReadingSettings />
          <ThemeToggle />
        </div>
      </div>
      <StoryRibbon />
    </header>
  );
}
