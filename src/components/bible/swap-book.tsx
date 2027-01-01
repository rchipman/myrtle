"use client";

import { useCallback, useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import Link from "@/components/myrtle/link";
import { byTestament } from "@/lib/bible/sections";
import { Popover } from "@/components/progress/progress-pop";

/** A book a side of the echoes page can swap to, with how many links the pair would show. */
export type SwapPick = {
  osis: string;
  name: string;
  href: string;
  count: number;
};

/**
 * Swap the book on one side of the echoes page, as on a device comparison
 * page (Rob, 2026-12-13): every book that links with the other side, under
 * the nine sections in their two testaments, each with its count and a faint
 * bar. Books with no links are left out. The list is portaled and kept inside the screen's edges, below
 * the button or above it when there's no room (Popover).
 */
export function SwapBook({
  current,
  side,
  picks,
}: {
  current: string;
  /** Which book it swaps, for the button's name: "Genesis". */
  side: string;
  picks: SwapPick[];
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = useCallback(() => setAnchor(null), []);
  const id = useId();
  const shown = picks.filter((p) => p.count > 0);
  const most = Math.max(1, ...shown.map((p) => p.count));
  const groups = byTestament(shown, (p) => p.osis).map((t) => (
    <section
      key={t.id}
      className="space-y-(--space-3) not-first:pt-(--space-3)"
    >
      <h3 className="px-2 type-headline-s text-ink">{t.label}</h3>
      {t.sections.map((s) => (
        <section key={s.id}>
          <h4 className="px-2 pb-1 type-ui-label-s text-ink-muted">
            {s.label}
          </h4>
          <ul className="grid grid-cols-1 gap-px sm:grid-cols-2">
            {s.books.map((p) => (
              <li key={p.osis}>
                <Link
                  href={p.href}
                  onClick={close}
                  aria-current={p.osis === current ? "page" : undefined}
                  className="relative flex items-baseline justify-between gap-2 overflow-hidden rounded-sm px-2 py-1 font-sans text-sm text-ink hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-focus aria-[current=page]:bg-surface-sunken aria-[current=page]:font-semibold"
                >
                  {/* a faint bar: how many links, against the most */}
                  <span
                    aria-hidden
                    className="absolute inset-y-1 left-0 rounded-r-sm bg-gilt/15"
                    style={{ width: `${(p.count / most) * 100}%` }}
                  />
                  <span className="relative truncate">{p.name}</span>
                  <span className="relative shrink-0 text-xs text-ink-muted tabular-nums">
                    {p.count}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  ));
  return (
    <>
      <button
        type="button"
        aria-expanded={anchor !== null}
        aria-controls={anchor ? id : undefined}
        aria-label={`Swap ${side} for another book`}
        onClick={(e) => {
          const el = e.currentTarget;
          setAnchor((a) => (a ? null : el));
        }}
        className="group/swap inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-surface-raised/90 px-2.5 font-sans text-xs font-medium text-ink shadow-raised backdrop-blur-sm select-none hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:px-3"
      >
        <span className="max-sm:sr-only">Swap book</span>
        <ChevronDown
          aria-hidden
          className="size-3.5 transition-transform group-aria-expanded/swap:rotate-180"
        />
      </button>
      {anchor && (
        <Popover
          id={id}
          anchor={anchor}
          onClose={close}
          label={`Books to set beside the other side`}
          side="below"
          className="max-h-[min(22rem,calc(100vh-1rem))] w-[min(28rem,calc(100vw-1rem))] space-y-(--space-3) overflow-y-auto p-(--space-2)"
        >
          {groups}
        </Popover>
      )}
    </>
  );
}
