import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

/**
 * A thin bar for how far along something is. Ink for how far through
 * (a book, a path, a review); gilt for the way to an award (a level, a deck,
 * a seal). md (6px) on its own; sm (4px) under a line of text; xs (2px), the
 * hairline under a caption or a playing clip. muted for a count caption's
 * hairline, inverse over a dark scene. live follows playback: short linear
 * steps instead of the slow ease.
 * With a label it is a progressbar; without one it is decoration beside text
 * that already says the numbers.
 */
const FILL = {
  ink: "bg-ink",
  gilt: "bg-gilt",
  muted: "bg-ink-muted",
  inverse: "bg-white/80",
} as const;

export function ProgressBar({
  value,
  max = 100,
  label,
  valueText,
  tone = "ink",
  size = "md",
  min: floor = 0,
  live = false,
  className,
  style,
}: {
  value: number;
  max?: number;
  label?: string;
  valueText?: string;
  tone?: "ink" | "gilt" | "muted" | "inverse";
  size?: "xs" | "sm" | "md";
  live?: boolean;
  /** Smallest visible share in percent, so a start still shows (e.g. 2). */
  min?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const width = value > 0 ? Math.max(floor, share * 100) : 0;
  return (
    <span
      {...(label
        ? {
            role: "progressbar",
            "aria-label": label,
            "aria-valuemin": 0,
            "aria-valuemax": max,
            "aria-valuenow": Math.round(value),
            "aria-valuetext": valueText,
          }
        : { "aria-hidden": true })}
      className={cn(
        "block overflow-hidden rounded-full",
        tone === "inverse" ? "bg-white/20" : "bg-rule",
        size === "xs" ? "h-0.5" : size === "sm" ? "h-1" : "h-1.5",
        className,
      )}
      style={style}
    >
      <span
        className={cn(
          "block h-full rounded-full transition-[width] motion-reduce:transition-none",
          live ? "duration-300 ease-linear" : "duration-500",
          FILL[tone],
        )}
        style={{ width: `${width}%` }}
      />
    </span>
  );
}
