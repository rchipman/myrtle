import { cn } from "@/lib/cn";
import { ProgressBar } from "@/components/myrtle/progress-bar";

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
  return (
    <ProgressBar
      value={value}
      max={max}
      size="xs"
      tone="muted"
      className={cn("mt-1.5 w-full max-w-48", className)}
    />
  );
}
