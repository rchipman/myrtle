import { cn } from "@/lib/cn";
import type { KitRun } from "@/lib/tfl/kit";

/** A run's result: pass, fail, or the run that set the baseline. */
export function RunResult({ run }: { run?: KitRun }) {
  if (!run) return <span className="text-xs text-ink-muted">never run</span>;
  const label = run.baselined
    ? "baseline set"
    : run.ok === false
      ? "failed"
      : run.ok
        ? "passed"
        : "ran";
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
      <span
        className={cn(
          "inline-block size-2 rounded-full",
          run.ok === false ? "bg-cite" : "bg-ink",
        )}
      />
      {label} {run.date}
      {run.commit && <code>{run.commit}</code>}
    </span>
  );
}
