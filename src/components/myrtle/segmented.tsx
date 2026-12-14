"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SegmentedOption<T extends string | number> = {
  value: T;
  label: ReactNode;
  title?: string;
  /** e.g. the typeface choice shown in its own face. */
  style?: CSSProperties;
};

const SIZES = {
  sm: "h-6 px-2 text-[0.6875rem]",
  md: "h-8 px-3 text-xs",
  lg: "min-h-11 px-4 text-sm",
  fluid: "h-[1.9em] px-[0.6em]",
  icon: "size-8 justify-center",
} as const;

/**
 * One choice from a few, as a pill of buttons: a radiogroup, with the arrow
 * keys moving the choice as the pattern asks. The one recipe for every
 * single-choice switch (theme, mode, BSB/KJV, reading settings).
 */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  labelledBy,
  describedBy,
  size = "md",
  className,
  optionClassName,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** The group's name, unless a visible label names it (labelledBy). */
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  /** sm 24px, md 32px, lg 44px (a touch target on its own), fluid in em, icon square. */
  size?: keyof typeof SIZES;
  className?: string;
  /** Rare tuning to match a neighbour (the chapter bar's pills). */
  optionClassName?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const move = (by: number) => {
    const i = options.findIndex((o) => o.value === value);
    const next = options[(i + by + options.length) % options.length];
    onChange(next.value);
    box.current
      ?.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)
      ?.focus();
  };
  return (
    <div
      ref={box}
      role="radiogroup"
      aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") move(1);
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") move(-1);
        else return;
        e.preventDefault();
      }}
      className={cn(
        "inline-flex flex-wrap rounded-pill border border-rule bg-surface-raised p-0.5",
        className,
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          data-value={o.value}
          data-tip={o.title}
          style={o.style}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex cursor-pointer items-center rounded-pill font-ui transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus motion-reduce:transition-none",
            SIZES[size],
            value === o.value
              ? "bg-surface-sunken text-ink"
              : "text-ink-muted hover:text-ink",
            optionClassName,
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
