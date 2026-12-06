import { Flower, LEAF, LEAVES } from "./brand";
import { cn } from "@/lib/cn";

const STEM = "M60 350 C100 280 130 200 190 70";
/** Fuller leaves than the brand mark's, so the sprig reads at badge size. */
const LUSH = 1.8;

/**
 * The myrtle sprig as a reward that grows: its leaves unfurl, pair by pair from
 * the foot of the stem, as `grown` goes from 0 to 1, and its gilt flower
 * blooms when `bloom` is set (a card collected). Leaves not yet grown show as
 * pale leaves, so the reader sees what is still to come. With reduced
 * motion the leaves and flower fade in instead (globals.css `.sprig-*`).
 */
export function GrowingSprig({
  grown,
  bloom,
  size = 72,
  className,
}: {
  /** 0 to 1: the share of the leaves unfurled. */
  grown: number;
  bloom: boolean;
  size?: number;
  className?: string;
}) {
  const open = Math.round(Math.max(0, Math.min(1, grown)) * LEAVES.length);
  return (
    <svg
      viewBox="40 40 200 330"
      width={(size * 200) / 330}
      height={size}
      aria-hidden
      className={cn("growing-sprig shrink-0 overflow-visible", className)}
    >
      <path
        d={STEM}
        fill="none"
        stroke="var(--ink)"
        // About 1.75px on screen at any size, so a small sprig doesn't thin
        // to a hairline.
        strokeWidth={Math.max(4, (330 / size) * 1.75)}
        strokeLinecap="round"
      />
      {LEAVES.map(([x, y, r, s], i) => (
        <g
          key={i}
          transform={`translate(${x} ${y}) rotate(${r}) scale(${s * LUSH})`}
        >
          <path d={LEAF} fill="var(--rule-strong)" opacity={0.55} />
          <path
            d={LEAF}
            fill="var(--ink)"
            className="sprig-leaf"
            data-open={i < open || undefined}
            style={{ transitionDelay: `${(i % 4) * 90}ms` }}
          />
        </g>
      ))}
      <g transform="translate(194 62)">
        <circle r={5} fill="var(--rule-strong)" />
        <g className="sprig-flower" data-open={bloom || undefined}>
          <Flower />
        </g>
      </g>
    </svg>
  );
}
