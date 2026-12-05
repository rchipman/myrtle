/**
 * Myrtle brand marks, drawn inline so they follow the active theme.
 * Geometry is taken from docs/brand/*.svg (concept C, "Illuminated initial").
 * The M is live IM Fell English text, as in the drafts; final exported assets
 * will outline it (see docs/PROGRESS.md).
 */
import { cn } from "@/lib/cn";

const LEAVES: Array<[number, number, number, number]> = [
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
const LEAF = "M0 0 C8 -8 22 -8 30 0 C22 8 8 8 0 0 Z";
const PETALS = [0, 72, 144, 216, 288];
const STAMENS = [22, 67, 112, 157, 202, 247, 292, 337];

/** Gilded five-petal myrtle flower, centred at 0,0, radius ≈ 22. */
function Flower({ detail = true }: { detail?: boolean }) {
  return (
    <g>
      <g fill="var(--gilt)" stroke="var(--ink)" strokeWidth={2}>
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
          <g stroke="var(--ink)" strokeWidth={1.2}>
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
          <g fill="var(--ink)">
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

/**
 * The flowering branch, in the logo's 400×400 coordinate space.
 * `halo` paints a background-colored outline so the branch reads over a letter.
 */
export function SprigPaths() {
  return (
    <g transform="translate(22 24) scale(0.88)">
      <path
        d="M60 350 C100 280 130 200 190 70"
        fill="none"
        stroke="var(--page)"
        strokeWidth={10}
        strokeLinecap="round"
      />
      <path
        d="M60 350 C100 280 130 200 190 70"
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
        {LEAVES.map(([x, y, r, s], i) => (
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

type MarkProps = { size?: number; className?: string; title?: string };

/** Full mark — use at ≥ 96px. */
export function MyrtleMark({
  size = 120,
  className,
  title = "Myrtle",
}: MarkProps) {
  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={className}
    >
      <text
        x={200}
        y={282}
        textAnchor="middle"
        fontSize={250}
        fill="var(--ink)"
        style={{ fontFamily: "var(--font-im-fell), serif" }}
      >
        M
      </text>
      <SprigPaths />
    </svg>
  );
}

/** Simplified mark — enlarged M + gilded flower, for 16–64px. */
export function MyrtleMarkSmall({
  size = 32,
  className,
  title = "Myrtle",
}: MarkProps) {
  return (
    <svg
      viewBox="0 0 400 400"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={className}
    >
      <text
        x={190}
        y={330}
        textAnchor="middle"
        fontSize={380}
        fill="var(--ink)"
        style={{ fontFamily: "var(--font-im-fell), serif" }}
      >
        M
      </text>
      <g transform="translate(318 78) scale(1.45)">
        <g fill="var(--gilt)" stroke="var(--ink)" strokeWidth={2}>
          {PETALS.map((r) => (
            <ellipse
              key={r}
              cx={0}
              cy={-11}
              rx={7.5}
              ry={11}
              transform={`rotate(${r})`}
            />
          ))}
        </g>
        <circle cx={0} cy={0} r={4} fill="var(--ink)" />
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
          A Tiny Forest Labs project
        </span>
      )}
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
