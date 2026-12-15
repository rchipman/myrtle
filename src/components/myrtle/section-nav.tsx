"use client";
/**
 * The section bar on a book overview and an era front door: one line of the
 * page's sections, gilt marks between. It stays at the top of the window as
 * the page scrolls (Rob, 2026-12-08: "the section nav ... needs to stay
 * sticky on scroll"), the section being read underlined. On a phone it is
 * one line that scrolls sideways, keeping the current section in view.
 */
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export function SectionNav({
  title,
  sections,
  className,
}: {
  /** The book's or era's name, in place of "On this page" (Rob, 2026-12-08). */
  title: string;
  sections: Array<[id: string, label: string]>;
  className?: string;
}) {
  const current = useCurrentSection(sections.map(([id]) => id));
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (!current) return;
    list.current
      ?.querySelector<HTMLElement>(`[href="#${current}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current]);

  return (
    <nav
      aria-labelledby="contents"
      className={cn(
        "sticky top-0 z-30 flex items-center gap-x-(--space-3) border-y border-rule bg-page/95 py-(--space-3) font-sans text-sm backdrop-blur-sm",
        className,
      )}
    >
      <h2
        id="contents"
        className="mr-(--space-2) shrink-0 font-read text-lg leading-none font-medium text-ink max-sm:sr-only"
      >
        {title}
        <span className="sr-only">: on this page</span>
      </h2>
      <ol
        ref={list}
        className="flex min-w-0 items-center gap-x-(--space-3) overflow-x-auto [scrollbar-width:none] max-sm:-mx-1 max-sm:px-1"
      >
        {sections.map(([id, label], i) => (
          <li key={id} className="flex shrink-0 items-center gap-x-(--space-3)">
            {i > 0 && (
              <span
                aria-hidden
                className="size-1 rotate-45 rounded-[1px] bg-gilt"
              />
            )}
            <a
              href={`#${id}`}
              aria-current={current === id ? "location" : undefined}
              className={cn(
                // 24 px tall to tap (WCAG 2.5.8), the row's height unchanged
                "contents-link -my-0.5 inline-block py-0.5 whitespace-nowrap",
                current === id &&
                  "font-medium decoration-gilt! decoration-2 underline-offset-[0.35em]",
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

/**
 * The section whose top has passed just under a sticky bar, latest first;
 * two side by side (the overview's stories and cast) go to the first. Shared
 * by this bar and the Settings page's side nav.
 */
export function useCurrentSection(
  sectionIds: string[],
  /** At the very bottom, the last section, even when it is too short to reach the bar. */
  lastAtBottom = false,
): string | null {
  const [current, setCurrent] = useState<string | null>(null);
  const ids = sectionIds.join(" ");
  useEffect(() => {
    const pick = () => {
      let at: string | null = null;
      let best = -Infinity;
      for (const id of ids.split(" ")) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 140 && top > best + 1) {
          at = id;
          best = top;
        }
      }
      const bottom =
        lastAtBottom &&
        innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      setCurrent(bottom ? ids.split(" ").at(-1)! : at);
    };
    pick();
    addEventListener("scroll", pick, { passive: true });
    return () => removeEventListener("scroll", pick);
  }, [ids, lastAtBottom]);
  return current;
}
