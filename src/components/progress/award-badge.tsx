"use client";

import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import { LEAF } from "@/components/myrtle/brand";

export type BadgeTier = 1 | 2 | 3 | 4;

export const TIER_NAMES: Record<BadgeTier, string> = {
  1: "Ink stamp",
  2: "Embossed seal",
  3: "Gold foil",
  4: "Illuminated",
};

const GOLD = ["#f6e3a1", "#d4a845", "#9a6f1c", "#e9c86a"];
const SEPIA = "#6e4a2a";

/** Points of a serrated (notary) edge, `teeth` teeth between r1 and r2. */
function serrated(teeth: number, r1: number, r2: number) {
  const pts: string[] = [];
  for (let i = 0; i < teeth * 2; i++) {
    const a = (Math.PI * i) / teeth;
    const r = i % 2 ? r1 : r2;
    pts.push(
      `${(Math.sin(a) * r).toFixed(2)},${(-Math.cos(a) * r).toFixed(2)}`,
    );
  }
  return pts.join(" ");
}

/** Sunburst rays between r1 and r2. */
function rays(n: number, r1: number, r2: number) {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    const w = Math.PI / n / 1.6;
    const p = (ang: number, r: number) =>
      `${(Math.sin(ang) * r).toFixed(2)},${(-Math.cos(ang) * r).toFixed(2)}`;
    out.push(`M${p(a - w, r1)}L${p(a, r2)}L${p(a + w, r1)}Z`);
  }
  return out.join("");
}

/** A laurel sprig curving up each side from the bottom. */
function Laurel({ r, fill }: { r: number; fill: string }) {
  const leaves = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const deg = 180 + side * (22 + k * 17); // from the bottom up the side
      const a = (deg * Math.PI) / 180;
      const x = Math.sin(a) * r;
      const y = -Math.cos(a) * r;
      const tangent = deg + (side < 0 ? 90 : -90) + side * 25;
      leaves.push(
        <path
          key={`${side}-${k}`}
          d={LEAF}
          fill={fill}
          transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${tangent - 90}) scale(0.3)`}
        />,
      );
    }
  }
  const arc = (side: number) => {
    const p = (deg: number) => {
      const a = ((180 + side * deg) * Math.PI) / 180;
      return `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`;
    };
    return `M${p(14)} A${r} ${r} 0 0 ${side < 0 ? 0 : 1} ${p(130)}`;
  };
  return (
    <g>
      <path d={arc(-1)} fill="none" stroke={fill} strokeWidth={0.7} />
      <path d={arc(1)} fill="none" stroke={fill} strokeWidth={0.7} />
      {leaves}
    </g>
  );
}

/**
 * The award stamp in four steps, each finer than the last (Rob,
 * 2026-12-12): ink, a blind-embossed seal, gold foil with laurel, then
 * illuminated in the award's own colour with a gold sunburst. Not got: the
 * shape's outline only.
 */
export function AwardBadge({
  icon: Icon,
  tier,
  got = true,
  hue = "#24406e",
  size = 56,
}: {
  icon: LucideIcon;
  tier: BadgeTier;
  got?: boolean;
  /** The illuminated step's ground colour. */
  hue?: string;
  size?: number;
}) {
  const id = useId().replace(/:/g, "");
  const icon = size * (tier === 4 ? 0.3 : 0.32);

  if (!got) {
    return (
      <span
        className="relative inline-grid place-items-center text-ink-muted/60"
        style={{ width: size, height: size }}
      >
        <svg viewBox="-32 -32 64 64" className="absolute inset-0" aria-hidden>
          {tier === 2 ? (
            <polygon
              points={serrated(36, 27, 29.5)}
              fill="none"
              stroke="currentColor"
              strokeWidth={0.8}
              strokeDasharray="2 2"
            />
          ) : (
            <circle
              r={tier >= 3 ? 28 : 26}
              fill="none"
              stroke="currentColor"
              strokeWidth={0.8}
              strokeDasharray="2 2"
            />
          )}
        </svg>
        <Icon
          style={{ width: icon, height: icon }}
          strokeWidth={1.4}
          aria-hidden
        />
      </span>
    );
  }

  return (
    <span
      className="relative inline-grid place-items-center"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="-32 -32 64 64"
        className="absolute inset-0 overflow-visible"
        aria-hidden
      >
        <defs>
          <filter id={`ink${id}`} x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.9"
              numOctaves={2}
              seed={4}
            />
            <feDisplacementMap in="SourceGraphic" scale={1.6} />
          </filter>
          <filter id={`press${id}`}>
            <feDropShadow
              dx={-0.6}
              dy={-0.6}
              stdDeviation={0.4}
              floodColor="#fff"
              floodOpacity={0.9}
            />
            <feDropShadow
              dx={0.9}
              dy={1.2}
              stdDeviation={0.7}
              floodColor="#4a361a"
              floodOpacity={0.6}
            />
          </filter>
          <linearGradient id={`gold${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={GOLD[0]} />
            <stop offset="0.35" stopColor={GOLD[1]} />
            <stop offset="0.7" stopColor={GOLD[2]} />
            <stop offset="1" stopColor={GOLD[3]} />
          </linearGradient>
          <radialGradient id={`ground${id}`} cx="0.4" cy="0.35" r="0.75">
            <stop offset="0" stopColor={hue} stopOpacity={0.75} />
            <stop offset="1" stopColor={hue} />
          </radialGradient>
        </defs>

        {tier === 1 && (
          <g
            filter={`url(#ink${id})`}
            transform="rotate(-7)"
            stroke={SEPIA}
            fill="none"
            opacity={0.85}
          >
            <circle r={26} strokeWidth={2.2} />
            <circle r={21.5} strokeWidth={0.8} />
          </g>
        )}

        {tier === 2 && (
          <g filter={`url(#press${id})`}>
            <polygon points={serrated(36, 27, 29.5)} fill="#dccaa3" />
            <circle r={24} fill="none" stroke="#b39c6e" strokeWidth={0.9} />
            <circle
              r={21}
              fill="none"
              stroke="#b39c6e"
              strokeWidth={0.5}
              strokeDasharray="0.6 1.4"
            />
          </g>
        )}

        {tier === 3 && (
          <g>
            <Laurel r={29} fill={`url(#gold${id})`} />
            <circle
              r={24.5}
              fill="#f8efd8"
              stroke={`url(#gold${id})`}
              strokeWidth={2.6}
            />
            <circle
              r={20.5}
              fill="none"
              stroke={`url(#gold${id})`}
              strokeWidth={0.7}
            />
          </g>
        )}

        {tier === 4 && (
          <g>
            <path d={rays(32, 24, 31.5)} fill={`url(#gold${id})`} />
            <circle r={25} fill={`url(#gold${id})`} />
            <circle r={23} fill={`url(#ground${id})`} />
            <circle
              r={20.5}
              fill="none"
              stroke={`url(#gold${id})`}
              strokeWidth={0.8}
            />
            <circle
              r={19}
              fill="none"
              stroke={`url(#gold${id})`}
              strokeWidth={0.4}
              strokeDasharray="0.5 1.3"
            />
          </g>
        )}
      </svg>
      <Icon
        className="relative"
        style={{
          width: icon,
          height: icon,
          color:
            tier === 1
              ? SEPIA
              : tier === 2
                ? "#7d6640"
                : tier === 3
                  ? GOLD[2]
                  : GOLD[0],
          filter:
            tier === 2
              ? "drop-shadow(-0.5px -0.5px 0 #fff) drop-shadow(0.6px 0.8px 0.4px rgb(74 54 26 / .6))"
              : tier === 1
                ? "opacity(.85)"
                : undefined,
          transform: tier === 1 ? "rotate(-7deg)" : undefined,
        }}
        strokeWidth={tier === 4 ? 1.6 : 1.5}
        aria-hidden
      />
    </span>
  );
}
