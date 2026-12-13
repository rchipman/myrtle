"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
  title?: string;
};

/**
 * One choice from a few, as a pill of buttons (the mode toggle's recipe):
 * a radiogroup, with the arrow keys moving the choice as the pattern asks.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
  className,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: "sm" | "md";
  className?: string;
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
      aria-label={label}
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
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex items-center rounded-pill font-ui transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
            size === "sm" ? "h-6 px-2 text-[0.6875rem]" : "h-8 px-3 text-xs",
            value === o.value
              ? "bg-surface-sunken text-ink"
              : "text-ink-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
