/**
 * A tier's diamonds, the one drawing of them (Rob, 2026-12-12 and 2026-12-28):
 * on a cover's bar (journey-row), and off a cover on a short line of their own.
 */
import type { SealTier } from "@/components/passport/awards";
import { cn } from "@/lib/cn";

/** What a finished book has won: the Explorer stamp, or a Scholar seal's tier. */
export type BookWon = "stamp" | SealTier;

/* the diamonds on a won book's bar (Rob, 2026-12-12), square and sharp, in cover units
   about the bar's middle, with the bar showing between them: [x, half diagonal, filled] */
export const DIAMONDS: Record<BookWon, Array<[number, number, boolean]>> = {
  stamp: [[0, 4.2, false]],
  bronze: [[0, 4.2, true]],
  silver: [
    [-9, 4.2, true],
    [9, 4.2, true],
  ],
  gold: [
    [-14.5, 3.2, true],
    [0, 5.4, true],
    [14.5, 3.2, true],
  ],
};
/** The bar's break either side of a diamond. */
export const CLEAR = 1.8;

/** Explorer plus: the small solid diamond inside the open one. */
const INNER_R = 1.8;
export const inner = (ink: string, style?: React.CSSProperties) => (
  <path
    key="inner"
    d={`M0 ${-INNER_R}L${INNER_R} 0L0 ${INNER_R}L${-INNER_R} 0Z`}
    fill={ink}
    style={style}
  />
);

export function WonDiamonds({
  won,
  ink,
  reflected,
  fresh,
}: {
  won: BookWon;
  ink: string;
  reflected?: boolean;
  fresh?: boolean;
}) {
  return [
    ...DIAMONDS[won].map(([x, r, filled], i) => (
      <path
        key={x}
        className={fresh ? "tier-fresh" : undefined}
        style={fresh ? { animationDelay: `${200 + i * 120}ms` } : undefined}
        d={`M${x} ${-r}L${x + r} 0L${x} ${r}L${x - r} 0Z`}
        fill={filled ? ink : "none"}
        stroke={filled ? "none" : ink}
        strokeWidth={1.1}
        strokeLinejoin="miter"
      />
    )),
    won === "stamp" && reflected ? inner(ink) : null,
  ];
}

/**
 * A tier's diamonds on their short bar, off a cover: under an award on the
 * Awards page, and in the wreath's gap. Drawn in the text's colour about 0,0,
 * 52 by 14, the bar broken round each diamond as a cover's is.
 */
export function TierMark({
  won,
  reflected,
  bar = "var(--gilt)",
  fresh,
}: {
  won: BookWon;
  reflected?: boolean;
  /** The bar's colour. */
  bar?: string;
  /** Won just now: the diamonds set in, one after another. */
  fresh?: boolean;
}) {
  const half = 26;
  const gaps = DIAMONDS[won].map(([x, r]) => [x - r - CLEAR, x + r + CLEAR]);
  const starts = [-half, ...gaps.map(([, b]) => b)];
  const ends = [...gaps.map(([a]) => a), half];
  return (
    <>
      <path
        d={starts.map((x, i) => `M${x} 0H${ends[i]}`).join("")}
        fill="none"
        stroke={bar}
        strokeWidth={1}
      />
      <WonDiamonds
        won={won}
        ink="currentColor"
        reflected={reflected}
        fresh={fresh}
      />
    </>
  );
}

/**
 * A tier's mark on a line of its own, won in ink or still to come and faint:
 * under each award on the Awards page and in a test's standing, the one
 * drawing for both (Rob, 2026-12-28).
 */
export function TierLine({
  earned,
  ...mark
}: {
  won: BookWon;
  reflected?: boolean;
  fresh?: boolean;
  earned: boolean;
}) {
  return (
    <svg
      aria-hidden
      viewBox="-26 -7 52 14"
      className={cn(
        "h-3.5 w-13 shrink-0",
        earned ? "text-ink" : "text-ink-faint grayscale",
      )}
    >
      <TierMark {...mark} bar={earned ? undefined : "var(--rule-strong)"} />
    </svg>
  );
}
