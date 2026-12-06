"use client";
/**
 * The path's one-line summary from the reader's own records (sessions done,
 * where they are). The stops themselves are drawn by path-journey.tsx.
 */
import { usePath, usePathProgress } from "./path-context";

export function PathSummaryLine() {
  const path = usePath();
  const p = usePathProgress();
  if (!path || !p) return null;
  const text = p.finished
    ? `All ${p.total} sessions done.`
    : p.started
      ? `Session ${p.current!.n} of ${p.total} · ${p.percent}% of the path`
      : `${p.total} sessions · start whenever you like`;
  return (
    <p className="mt-(--space-3) type-ui-label text-ink" role="status">
      {text}
    </p>
  );
}
