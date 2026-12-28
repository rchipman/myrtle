"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Link from "@/components/myrtle/link";
import { usePath, usePathProgress } from "@/components/path/path-context";
import { ERAS, ribbonEra } from "@/lib/story";
import { cn } from "@/lib/cn";
import { CONTAINER } from "@/lib/ui";

/**
 * Thin breadcrumb of the grand story, on every page: a surface-sunken strip,
 * eras in ui-caption, the reader's place on the path in ink with a small gilt
 * marker: the era of their current session (the start, until they begin, and
 * the last session's era once the path is finished). An era's own page lights
 * that era instead (design-review-rule-breaks). Each era opens its front
 * door (/eras/<era>, Rob, 2026-12-08), or that part of the story in the Atlas
 * while its door is still unwritten. Where the strip is wider than the screen
 * (a phone) it is scrolled sideways to the lit era.
 */
export function StoryRibbon({ doors }: { doors: readonly string[] }) {
  const page = usePathname();
  const path = usePath();
  const progress = usePathProgress();
  const sessions = path?.sessions ?? [];
  const at = progress?.current
    ? sessions[progress.current.n - 1]
    : progress?.finished
      ? sessions.at(-1)
      : sessions[0];
  const era = ribbonEra(page, at?.era);
  const strip = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const box = strip.current;
    const lit = box?.querySelector("[aria-current]")?.getBoundingClientRect();
    if (!box || !lit) return;
    const own = box.getBoundingClientRect();
    // its middle to the strip's middle; the ends stop it by themselves
    box.scrollLeft += lit.left + lit.width / 2 - (own.left + own.width / 2);
  }, [era]);
  return (
    <nav
      aria-label="Where you are in the story"
      className="border-y border-rule bg-surface-sunken"
    >
      <ol
        ref={strip}
        className={cn(
          CONTAINER,
          "flex items-center overflow-x-auto py-2 type-ui-caption whitespace-nowrap text-ink-muted [scrollbar-width:none]",
        )}
      >
        {ERAS.map((e, i) => {
          const here = e.id === era;
          return (
            <li key={e.id} className="relative flex items-center">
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
