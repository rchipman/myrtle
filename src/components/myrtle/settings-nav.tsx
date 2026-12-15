"use client";
/**
 * The Settings page's contents (Rob, 2026-12-15: settings on their own page
 * with a left nav to jump between sections). A sticky column on the left from
 * large screens; above the sections, one sticky line that scrolls sideways,
 * on smaller ones, ruled above and below like SectionNav (Rob, 12-15: without
 * the top rule it floats before it sticks). The section in view is marked.
 */
import { cn } from "@/lib/cn";
import { useCurrentSection } from "./section-nav";

export function SettingsNav({
  sections,
  className,
}: {
  sections: Array<[id: string, label: string]>;
  className?: string;
}) {
  const current =
    useCurrentSection(
      sections.map(([id]) => id),
      true,
    ) ?? sections[0]?.[0];
  return (
    <nav
      aria-label="Settings sections"
      className={cn(
        "sticky top-0 z-20 font-ui text-sm max-lg:border-y max-lg:border-rule max-lg:bg-page/95 max-lg:py-(--space-2) max-lg:backdrop-blur-sm lg:top-(--space-6)",
        className,
      )}
    >
      <ol className="flex gap-1 overflow-x-auto [scrollbar-width:none] lg:flex-col">
        {sections.map(([id, label]) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={current === id ? "location" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-lg px-3 whitespace-nowrap text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-focus lg:min-h-10",
                current === id && "bg-surface-sunken font-medium text-ink",
              )}
            >
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
