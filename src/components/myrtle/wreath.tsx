import type { ReactNode } from "react";
import { STAMP_GREEN } from "@/components/myrtle/book-stamp";
import { TierMark, type BookWon } from "@/components/progress/journey-row";
import { METAL } from "@/lib/tiers";
import { cn } from "@/lib/utils";

/**
 * The wreath the whole Bible's award alone wears (awards-look; Rob,
 * 2026-12-18: "this is so fancy"), drawn in code: two laurel sprigs up the
 * sides, a ring of 66 beads, one for each book, and the tier's diamonds where
 * the sprigs part at the top. Green for the Explorer, then the award metals.
 */
const TONE: Record<BookWon, { line: string; wash: number }> = {
  stamp: { line: STAMP_GREEN.ink, wash: 22 },
  bronze: { line: METAL.bronze.ink, wash: 30 },
  silver: { line: METAL.silver.ink, wash: 22 },
  gold: { line: "var(--gilt)", wash: 55 },
};
const FAINT = { line: "var(--rule-strong)", wash: 22 };
/** Pairs of leaves up each side, and the turn from one to the next. */
const PAIRS = 11;
const TURN = 13;
const BEADS = 66;

export function Wreath({
  won,
  reflected,
  size,
  faint,
  children,
}: {
  won: BookWon;
  /** Explorer plus: the small diamond inside the open one. */
  reflected?: boolean;
  size: number;
  /** Not earned yet: every tier in the same faint ink. */
  faint?: boolean;
  /** The stamp or seal it goes round. */
  children: ReactNode;
}) {
  const { line, wash } = faint ? FAINT : TONE[won];
  return (
    <span
      className="relative grid place-items-center"
      style={{ width: size, height: size }}
    >
      <svg
        aria-hidden
        viewBox="0 0 200 200"
        className={cn(
          "absolute inset-0 size-full overflow-visible",
          faint && "grayscale",
        )}
      >
        <g
          stroke={line}
          strokeWidth={0.8}
          style={{
            fill: `color-mix(in oklab, ${line} ${wash}%, var(--surface-raised))`,
          }}
        >
          {[-1, 1].map((side) => (
            <g key={side}>
              <path
                d={
                  side < 0
                    ? "M87.06 192.1A93 93 0 0 1 40.22 28.76"
                    : "M112.94 192.1A93 93 0 0 0 159.78 28.76"
                }
                style={{ fill: "none" }}
                strokeWidth={1.1}
              />
              {Array.from({ length: PAIRS }, (_, i) => (
                <g
                  key={i}
                  transform={`rotate(${180 - side * (8 + TURN * i)} 100 100)`}
                >
                  {[4, 10].map((cy, k) => {
                    const cx = 100 - side * 4;
                    const lean = side * (k ? -30 : 30);
                    return (
                      <ellipse
                        key={cy}
                        cx={cx}
                        cy={cy}
                        rx={6}
                        ry={2.2}
                        transform={`rotate(${lean} ${cx} ${cy})`}
                      />
                    );
                  })}
                </g>
              ))}
            </g>
          ))}
        </g>
        <circle
          cx={100}
          cy={100}
          r={78}
          pathLength={BEADS}
          transform="rotate(-90 100 100)"
          fill="none"
          stroke={line}
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeDasharray="0 1"
        />
        <g
          transform="translate(100 9) scale(1.5)"
          className={faint ? "text-ink-faint" : "text-ink"}
        >
          <TierMark
            won={won}
            reflected={reflected}
            bar={faint ? "var(--rule-strong)" : undefined}
          />
        </g>
      </svg>
      {children}
    </span>
  );
}
