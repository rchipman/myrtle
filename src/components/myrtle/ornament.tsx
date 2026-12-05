import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
 * Section dividers in the manuscript manner, in place of decorative map lines.
 * Hairlines are `rule`; the sprig is `ink-faint` (decorative only, so no gilt:
 * gold stays for the logo flower and the "you are here" marker).
 */

// A pointed oval leaf from its base at 0,0, pointing along +x.
const LEAF = "M0 0C2.5 -2.6 7 -2.6 10 0C7 2.6 2.5 2.6 0 0Z";
// [x on the stem, angle]: pairs angled forward, one above and one below.
const LEAVES: Array<[number, number]> = [
  [9, -38],
  [12, 38],
  [21, -38],
  [24, 38],
  [33, -36],
  [36, 36],
];

/** A small horizontal myrtle sprig: stem, three leaf pairs, a five-petal flower. */
export function Sprig({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 24"
      aria-hidden
      className={cn("h-6 w-16 text-ink-faint", className)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      <path d="M2 12C16 12.5 32 11.5 50 12" strokeWidth={1.1} />
      <g fill="currentColor" stroke="none">
        {LEAVES.map(([x, r], i) => (
          <path
            key={i}
            d={LEAF}
            transform={`translate(${x} 12) rotate(${r})`}
          />
        ))}
      </g>
      <g transform="translate(55 12)" strokeWidth={0.9}>
        {[0, 72, 144, 216, 288].map((d) => (
          <ellipse
            key={d}
            cx={0}
            cy={-3.4}
            rx={2.1}
            ry={3.1}
            transform={`rotate(${d})`}
          />
        ))}
        <circle r={1.1} fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

/** Hairline, sprig, hairline: a quiet break between sections. */
export function SprigDivider({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("flex items-center gap-(--space-4)", className)}
    >
      <span className="h-px flex-1 bg-rule" />
      <Sprig />
      <span className="h-px flex-1 bg-rule" />
    </div>
  );
}

/**
 * A heading set between manuscript ruling: a pair of hairlines either side,
 * as a scribe rules a line before writing a rubric.
 */
export function RuledHeading({
  id,
  children,
  className,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  const rule = (
    <span aria-hidden className="flex flex-1 flex-col gap-[3px]">
      <span className="h-px bg-rule" />
      <span className="h-px bg-rule" />
    </span>
  );
  return (
    <h2
      id={id}
      className={cn(
        "flex items-center gap-(--space-4) type-ui-overline text-ink-muted",
        className,
      )}
    >
      {rule}
      <span>{children}</span>
      {rule}
    </h2>
  );
}
