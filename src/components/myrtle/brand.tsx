/**
 * Myrtle brand marks, drawn inline so they follow the active theme.
 * Geometry is taken from the final docs/brand/*.svg: the full mark is the
 * drop-cap composition, the small mark is "Apex". The M is the IM Fell English
 * glyph as a path (m-glyph.generated.ts), so it renders before the web font
 * loads and in the static icons (scripts/assets/brand-icons.tsx).
 * The flower's outline and heart use --flower-line / --flower-heart: ink on
 * Parchment, dark gold on Ink (never a light outline).
 */
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { M_GLYPH } from "./m-glyph.generated";

export const LEAVES: Array<[number, number, number, number]> = [
  [77, 318, -115, 1.1],
  [77, 318, -12, 1.1],
  [94, 283, -110, 1.05],
  [94, 283, -16, 1.05],
  [112, 246, -114, 1],
  [112, 246, -12, 1],
  [130, 204, -110, 0.95],
  [130, 204, -16, 0.95],
  [150, 159, -114, 0.85],
  [150, 159, -12, 0.85],
  [170, 115, -110, 0.75],
  [170, 115, -18, 0.75],
];
export const LEAF = "M0 0 C8 -8 22 -8 30 0 C22 8 8 8 0 0 Z";
const PETALS = [0, 72, 144, 216, 288];
const STAMENS = [22, 67, 112, 157, 202, 247, 292, 337];

/** The M as a path: `x` is the left edge (start anchor), `y` the baseline. */
function Letter({ x, y, size }: { x: number; y: number; size: number }) {
  const k = size / M_GLYPH.unitsPerEm;
  return (
    <path
      d={M_GLYPH.d}
      fill="var(--ink)"
      transform={`translate(${x} ${y}) scale(${k} ${-k})`}
    />
  );
}

/** Gilded five-petal myrtle flower, centred at 0,0, radius ≈ 22. */
export function Flower({ detail = true }: { detail?: boolean }) {
  return (
    <g>
      <g fill="var(--gilt)" stroke="var(--flower-line)" strokeWidth={2}>
        {PETALS.map((r) => (
          <ellipse
            key={r}
            cx={0}
            cy={-11}
            rx={7}
            ry={11}
            transform={`rotate(${r})`}
          />
        ))}
      </g>
      {detail && (
        <>
          <g stroke="var(--flower-heart)" strokeWidth={1.2}>
            {STAMENS.map((r) => (
              <line
                key={r}
                x1={0}
                y1={-4}
                x2={0}
                y2={-15}
                transform={`rotate(${r})`}
              />
            ))}
          </g>
          <g fill="var(--flower-heart)">
            {STAMENS.map((r) => (
              <circle
                key={r}
                cx={0}
                cy={-16}
                r={1.8}
                transform={`rotate(${r})`}
              />
            ))}
            <circle cx={0} cy={0} r={3.5} />
          </g>
        </>
      )}
    </g>
  );
}

/** Where the sprig sits in the full mark: crossing the M, flower above it. */
const MARK_SPRIG = "translate(-34.5 -15) scale(1.08)";

/**
 * The flowering branch, in the logo's 400×400 coordinate space. The stem and
 * leaves carry a page-coloured halo so the branch reads over a letter.
 * The default placement is the illuminated drop cap's.
 */
export function SprigPaths({
  transform = "translate(22 24) scale(0.88)",
  extend = 0,
}: {
  transform?: string;
  /** Run the stem on past its foot this far, with more leaves along it (the Explorer stamp). */
  extend?: number;
}) {
  // the stem's own line at its foot, carried straight on
  const ux = -40 / Math.hypot(40, 70);
  const uy = 70 / Math.hypot(40, 70);
  const foot = `M${60 + ux * extend} ${350 + uy * extend} L60 350`;
  const stem = `${extend ? foot : "M60 350"} C100 280 130 200 190 70`;
  // leaf pairs on the new stem, spaced as the others, stopping well short of
  // its end so the bare stem can cross the stamp's circle cleanly
  const more: Array<[number, number, number, number]> = [];
  for (let d = 2; d < extend - 60; d += 37)
    more.push(
      [60 + ux * d, 350 + uy * d, -115, 1.12],
      [60 + ux * d, 350 + uy * d, -12, 1.12],
    );
  return (
    <g transform={transform}>
      <path
        d={stem}
        fill="none"
        stroke="var(--page)"
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d={stem}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <g
        fill="var(--ink)"
        stroke="var(--page)"
        strokeWidth={3.5}
        style={{ paintOrder: "stroke" }}
      >
        {[...LEAVES, ...more].map(([x, y, r, s], i) => (
          <path
            key={i}
            d={LEAF}
            transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
          />
        ))}
        <circle cx={116} cy={304} r={6} />
        <circle cx={104} cy={314} r={6} />
      </g>
      <path
        d="M95 285 Q108 293 115 300 M97 288 Q102 300 104 309"
        fill="none"
        stroke="var(--ink)"
        strokeWidth={1.6}
      />
      <g transform="translate(194 62)">
        <Flower />
      </g>
    </g>
  );
}

type MarkProps = {
  size?: number;
  className?: string;
  title?: string;
  style?: CSSProperties;
};

/** Full mark, the drop-cap composition: use at ≥ 96px. */
export function MyrtleMark({
  size = 120,
  className,
  title = "Myrtle",
  style,
}: MarkProps) {
  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={className}
      style={style}
    >
      <Letter x={75} y={322} size={300} />
      <SprigPaths transform={MARK_SPRIG} />
    </svg>
  );
}

const APEX_SIZE = 360;

/** Small mark, "Apex": a large gilded flower crowning the M's centre peak. For 16–64px. */
export function MyrtleMarkSmall({
  size = 32,
  className,
  title = "Myrtle",
  style,
}: MarkProps) {
  const left = 200 - (M_GLYPH.advance * APEX_SIZE) / M_GLYPH.unitsPerEm / 2;
  const petals = (props: { fill: string; stroke: string; width: number }) => (
    <g fill={props.fill} stroke={props.stroke} strokeWidth={props.width}>
      {PETALS.map((r) => (
        <ellipse
          key={r}
          cx={0}
          cy={-16}
          rx={11}
          ry={16}
          transform={`rotate(${r})`}
        />
      ))}
    </g>
  );
  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={className}
      style={style}
    >
      <Letter x={left} y={345} size={APEX_SIZE} />
      <g transform="translate(200 92) scale(2)">
        {petals({ fill: "var(--page)", stroke: "var(--page)", width: 9 })}
        {petals({
          fill: "var(--gilt)",
          stroke: "var(--flower-line)",
          width: 2.6,
        })}
        <g fill="var(--flower-heart)">
          {[36, 108, 180, 252, 324].map((r) => (
            <circle key={r} cx={0} cy={-9} r={1.7} transform={`rotate(${r})`} />
          ))}
          <circle cx={0} cy={0} r={4.6} />
        </g>
      </g>
    </svg>
  );
}

/** "Myrtle" in IM Fell English italic, with the letter-spaced tagline. */
export function Wordmark({
  className,
  tagline = true,
  taglineClassName,
}: {
  className?: string;
  tagline?: boolean;
  taglineClassName?: string;
}) {
  return (
    <span className={cn("inline-flex flex-col leading-none", className)}>
      <span className="font-display text-[1.9em] italic tracking-[0.005em]">
        Myrtle
      </span>
      {tagline && (
        <span
          className={cn(
            "font-display mt-[0.35em] text-[0.62em] tracking-[0.22em] text-ink-muted uppercase",
            taglineClassName,
          )}
        >
          Explore God’s Word in context
        </span>
      )}
    </span>
  );
}

/**
 * The header's letterhead (Rob, 2026-12-06): the name in plain, upright
 * serif capitals, set wide like a printed letterhead, over the tagline.
 */
export function Letterhead({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex flex-col leading-none", className)}>
      <span className="font-reading text-[1.35rem] font-medium tracking-[0.24em] uppercase">
        Myrtle
      </span>
      <span className="mt-[0.45em] font-reading text-[0.62rem] tracking-[0.22em] text-ink-muted uppercase">
        Explore God’s Word in context
      </span>
    </span>
  );
}

/** Mark + wordmark lockup. */
export function Lockup({
  markSize = 56,
  className,
  taglineClassName,
}: {
  markSize?: number;
  className?: string;
  /** e.g. "max-sm:hidden" to drop the tagline on narrow headers */
  taglineClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      {markSize >= 96 ? (
        <MyrtleMark size={markSize} />
      ) : (
        <MyrtleMarkSmall size={markSize} />
      )}
      <Wordmark taglineClassName={taglineClassName} />
    </span>
  );
}
