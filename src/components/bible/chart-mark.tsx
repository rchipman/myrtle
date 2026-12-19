"use client";

import { useRouter } from "@/components/myrtle/nav-skeleton";
import type { CSSProperties, ReactNode } from "react";

/**
 * One mark of a numbers graph (a chapter's bar, a chapter's dot) that opens
 * its page on a click, without being a link of its own. Graph marks are
 * narrower than WCAG 2.2's 24 px targets, and the same pages are a proper
 * link away (the chapter grid, the book list), which 2.5.8 accepts as the
 * equivalent; the graph then adds no tab stops, only a shortcut for the
 * pointer (Rob, 2026-12-14: lines in the sand). The tooltip still shows on
 * hover, and a screen reader still reads each mark's label.
 */
export function ChartMark({
  href,
  label,
  tip,
  note,
  className,
  style,
  children,
}: {
  href: string;
  label: string;
  tip: string;
  note?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const router = useRouter();
  return (
    <span
      role="img"
      aria-label={label}
      data-tip={tip}
      data-tip-note={note}
      className={`cursor-pointer ${className ?? ""}`}
      style={style}
      onMouseEnter={() => router.prefetch(href)}
      onClick={() => router.push(href)}
    >
      {children}
    </span>
  );
}
