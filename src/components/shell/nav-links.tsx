"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Compass, Footprints, Map, Spline } from "lucide-react";
import { JOURNEY, NAV } from "@/lib/story";
import { cn } from "@/lib/cn";

const ICONS: Record<string, typeof BookOpen> = {
  "/read": BookOpen,
  "/atlas": Map,
  "/threads": Spline,
  "/beyond": Compass,
};

/**
 * The four doors as quiet text links, each with an icon. An ink hairline draws
 * in under a door on hover and stays under the current one. My Journey is the
 * header's one filled pill.
 */
export function NavLinks() {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <ul className="flex items-center gap-1 whitespace-nowrap md:gap-2">
      {NAV.map((n) => {
        const Icon = ICONS[n.href];
        const here = active(n.href);
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={here ? "page" : undefined}
              className={cn(
                "group relative inline-flex min-h-11 items-center gap-1.5 px-2.5 type-ui-label transition-colors duration-200 md:px-3",
                "after:absolute after:inset-x-2.5 after:bottom-1.5 after:h-px after:origin-left after:bg-ink after:transition-transform after:duration-200 motion-reduce:after:transition-none md:after:inset-x-3",
                here
                  ? "text-ink after:scale-x-100"
                  : "text-ink-muted after:scale-x-0 hover:text-ink hover:after:scale-x-100",
              )}
            >
              {Icon && (
                <Icon
                  aria-hidden
                  strokeWidth={1.75}
                  className={cn(
                    "size-4 transition-colors",
                    here ? "text-ink" : "text-ink-faint group-hover:text-ink",
                  )}
                />
              )}
              {n.label}
            </Link>
          </li>
        );
      })}
      <li className="ml-1 md:ml-3">
        <Link
          href={JOURNEY.href}
          aria-current={active(JOURNEY.href) ? "page" : undefined}
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-pill border border-ink bg-ink px-5 type-ui-label text-on-ink shadow-raised transition duration-200 hover:bg-ink/85 hover:shadow-lift motion-reduce:transition-none",
            active(JOURNEY.href) &&
              "outline-2 outline-offset-2 outline-rule-strong",
          )}
        >
          <Footprints aria-hidden strokeWidth={1.75} className="size-4" />
          {JOURNEY.label}
        </Link>
      </li>
    </ul>
  );
}
