import { cn } from "@/lib/cn";

/**
 * The hairline bar under a count caption ("3 of 12 cards read"). Decorative:
 * the caption beside it carries the numbers. The "caption and a thin bar"
 * treatment Rob picked in the eyebrows review (Dec 11, 2026).
 */
export function MetaBar({
  value,
  max,
  className,
}: {
  value: number;
  max: number;
  className?: string;
}) {
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <span
      aria-hidden
      className={cn(
        "mt-1.5 block h-0.5 w-full max-w-48 overflow-hidden rounded-full bg-rule",
        className,
      )}
    >
      <span
        className="block h-full rounded-full bg-ink-muted"
        style={{ width: `${Math.round(share * 100)}%` }}
      />
    </span>
  );
}
