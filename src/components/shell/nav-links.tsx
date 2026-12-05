"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { JOURNEY, NAV } from "@/lib/story";
import { cn } from "@/lib/cn";

export function NavLinks() {
  const path = usePathname();
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <ul className="flex items-center gap-0.5 font-sans text-sm whitespace-nowrap sm:gap-1">
      {NAV.map((n) => (
        <li key={n.href}>
          <Link
            href={n.href}
            aria-current={active(n.href) ? "page" : undefined}
            className={cn(
              "rounded-full px-2 py-1.5 transition-colors sm:px-3",
              active(n.href)
                ? "bg-surface-sunken font-medium text-fg"
                : "text-fg-muted hover:text-fg",
            )}
          >
            {n.label}
          </Link>
        </li>
      ))}
      <li aria-hidden className="mx-0.5 h-5 w-px bg-rule sm:mx-1" />
      <li>
        <Link
          href={JOURNEY.href}
          aria-current={active(JOURNEY.href) ? "page" : undefined}
          className={cn(
            "rounded-full border px-2.5 py-1.5 transition-colors sm:px-3",
            active(JOURNEY.href)
              ? "border-fg font-medium text-fg"
              : "border-rule text-fg-muted hover:border-fg-muted hover:text-fg",
          )}
        >
          {JOURNEY.label}
        </Link>
      </li>
    </ul>
  );
}
