"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type RailGroup = {
  title: string;
  items: { href: string; name: string; face: ReactNode }[];
};

/**
 * The sheet's right-hand rail on wide screens (Rob, 2026-12-08: "maybe a
 * floating table of content on the right hand side since its empty", then
 * "with related links (powers, peoples, people) underneath the toc"): the
 * sections, the one in view marked, then what it is connected to.
 */
export function SheetRail({
  toc,
  related,
}: {
  toc: { id: string; title: string }[];
  related: RailGroup[];
}) {
  const [active, setActive] = useState(toc[0]?.id);
  useEffect(() => {
    const els = toc
      .map((t) => document.getElementById(t.id))
      .filter((x): x is HTMLElement => !!x);
    // the last heading above a line a third of the way down the screen
    const pick = () => {
      const line = window.innerHeight / 3;
      let on = els[0]?.id;
      for (const el of els)
        if (el.getBoundingClientRect().top <= line) on = el.id;
      setActive(on);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => {
      window.removeEventListener("scroll", pick);
      window.removeEventListener("resize", pick);
    };
  }, [toc]);

  return (
    <div className="sticky top-24 max-h-[calc(100vh-7rem)] space-y-8 overflow-y-auto pb-4">
      <nav aria-label="On this sheet">
        <p className="mb-2 font-sans text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
          On this sheet
        </p>
        <ol className="border-l border-rule font-sans text-sm">
          {toc.map((t) => (
            <li key={t.id}>
              <a
                href={`#${t.id}`}
                aria-current={active === t.id ? "location" : undefined}
                className={cn(
                  "-ml-px block border-l-2 py-1 pl-3 leading-snug transition-colors",
                  active === t.id
                    ? "border-ink font-medium text-ink"
                    : "border-transparent text-ink-muted hover:text-ink",
                )}
              >
                {t.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {related.map((g) => (
        <section key={g.title} aria-label={g.title}>
          <p className="mb-2 font-sans text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
            {g.title}
          </p>
          <ul className="space-y-1.5 font-sans text-sm">
            {g.items.map((x) => (
              <li key={x.href}>
                <Link
                  href={x.href}
                  className="group flex items-center gap-2.5 rounded-md py-0.5 text-ink"
                >
                  <span className="shrink-0">{x.face}</span>
                  <span className="truncate underline decoration-transparent underline-offset-2 group-hover:decoration-rule-strong">
                    {x.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
