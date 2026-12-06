"use client";
/** A path card's progress line: sessions complete, or how to begin. */
import { useProgress } from "@/lib/progress/hooks";
import { pathProgress, type PathInfo } from "@/lib/progress/path";

export function PathChoiceProgress({ path }: { path: PathInfo }) {
  const state = useProgress();
  const p = state ? pathProgress(state, path) : null;
  const label = !p?.started
    ? `${p?.total ?? path.sessions.length} sessions`
    : p.finished
      ? "Walked: every session complete"
      : `${p.completed} of ${p.total} sessions complete`;
  return (
    <div className="space-y-2">
      <p className="type-ui-caption text-ink-muted">{label}</p>
      {p?.started && (
        <div
          role="progressbar"
          aria-label={`${path.title}: ${p.percent}% done`}
          aria-valuenow={p.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1 overflow-hidden rounded-full bg-rule"
        >
          <div className="h-full bg-ink" style={{ width: `${p.percent}%` }} />
        </div>
      )}
    </div>
  );
}
