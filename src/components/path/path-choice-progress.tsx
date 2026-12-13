"use client";
/**
 * A path card's progress line (sessions complete, or how many steps) and its
 * call to action, drawn as a button inside the card's link (Rob, 2026-12-08:
 * the card did not look clickable).
 */
import { ArrowRight } from "lucide-react";
import { useProgress } from "@/lib/progress/hooks";
import { pathProgress, type PathInfo } from "@/lib/progress/path";
import { buttonClass } from "@/components/myrtle/button";

export function PathChoiceProgress({ path }: { path: PathInfo }) {
  const state = useProgress();
  const p = state ? pathProgress(state, path) : null;
  const label = !p?.started
    ? `${p?.total ?? path.sessions.length} steps`
    : p.finished
      ? "Walked: every step complete"
      : `${p.completed} of ${p.total} steps complete`;
  const cta = !p?.started
    ? "Start the path"
    : p.finished
      ? "Walk it again"
      : "Continue";
  return (
    <div className="space-y-(--space-3)">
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
      <span className={`${buttonClass()} group-hover:bg-ink/85`}>
        {cta}
        <ArrowRight
          aria-hidden
          className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </span>
    </div>
  );
}
