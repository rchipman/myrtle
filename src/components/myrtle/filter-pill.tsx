import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

const SIZES = {
  sm: "h-7 gap-1 px-2.5 type-ui-caption",
  md: "min-h-9 gap-1.5 px-3 type-ui-caption",
  lg: "min-h-11 gap-1.5 px-4 font-ui text-sm",
} as const;

/**
 * A pill that turns a filter or a layer on and off: several can be on at once,
 * or none (pick one of a few that are always set → Segmented). Ink when on.
 * Sets aria-pressed from `on`, unless the caller says aria-expanded instead
 * (a pill that opens a panel).
 */
export function FilterPill({
  on,
  count,
  size = "md",
  className,
  children,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  on: boolean;
  count?: number;
  size?: keyof typeof SIZES;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={"aria-expanded" in rest ? undefined : on}
      {...rest}
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none",
        SIZES[size],
        on
          ? "border-ink bg-ink text-page"
          : "border-rule-strong text-ink hover:bg-surface-sunken",
        className,
      )}
    >
      {children}
      {count !== undefined && (
        <span
          className={cn("tabular-nums", on ? "text-page/70" : "text-ink-muted")}
        >
          {count}
        </span>
      )}
    </button>
  );
}
