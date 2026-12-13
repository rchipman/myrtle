"use client";

import Link from "@/components/myrtle/link";
import { usePath, usePathProgress } from "@/components/path/path-context";
import { ERAS } from "@/lib/story";
import { cn } from "@/lib/cn";
import { CONTAINER } from "@/lib/ui";

/**
 * Thin breadcrumb of the grand story, on every page: a surface-sunken strip,
 * eras in ui-caption, the reader's place on the path in ink with a small gilt
 * marker: the era of their current session (the start, until they begin, and
 * the last session's era once the path is finished). Each era opens its front
 * door (/eras/<era>, Rob, 2026-12-08), or that part of the story in the Atlas
 * while its door is still unwritten.
 */
export function StoryRibbon({ doors }: { doors: readonly string[] }) {
  const path = usePath();
  const progress = usePathProgress();
  const sessions = path?.sessions ?? [];
  const at = progress?.current
    ? sessions[progress.current.n - 1]
    : progress?.finished
      ? sessions.at(-1)
      : sessions[0];
  const era = at?.era ?? ERAS[0].id;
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
              <Link
                href={
                  doors.includes(e.id) ? `/eras/${e.id}` : `/atlas?era=${e.id}`
                }
                aria-current={here ? "step" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-sm underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-focus",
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
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
