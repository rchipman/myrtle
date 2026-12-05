"use client";

import { usePathProgress } from "@/lib/path-progress";
import { ERAS } from "@/lib/story";
import { cn } from "@/lib/cn";
import { CONTAINER } from "@/lib/ui";

/**
 * Thin breadcrumb of the grand story, on every page: a surface-sunken strip,
 * eras in ui-caption, the reader's place on the path in ink with a small gilt
 * marker (the start, until they begin). M1 is static; in M3 each era links to
 * that moment in the Atlas.
 */
export function StoryRibbon() {
  const { era } = usePathProgress();
  return (
    <nav
      aria-label="Where you are in the story"
      className="border-y border-rule bg-surface-sunken"
    >
      <ol
        className={cn(
          CONTAINER,
          "flex items-center overflow-x-auto py-2 type-ui-caption whitespace-nowrap text-ink-muted [scrollbar-width:none]",
        )}
      >
        {ERAS.map((e, i) => {
          const here = e.id === era;
          return (
            <li key={e.id} className="flex items-center">
              {i > 0 && (
                <span aria-hidden className="mx-2.5 h-px w-3 bg-rule-strong" />
              )}
              <span
                aria-current={here ? "step" : undefined}
                className={cn(
                  "flex items-center gap-1.5",
                  here && "font-medium text-ink",
                )}
              >
                {here && (
                  <span
                    aria-hidden
                    className="size-2 rotate-45 rounded-[1px] bg-gilt"
                  />
                )}
                {e.label}
                {here && <span className="sr-only"> (you are here)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
