"use client";

import Image from "@/components/myrtle/media-image";
import { useId } from "react";
import type { CSSProperties } from "react";
import { Flower, SprigPaths } from "@/components/myrtle/brand";
import { cn } from "@/lib/cn";

/**
 * The award for finishing a book (Rob's design, 2026-12-10): the myrtle flower
 * inside one circle, the book's name set along the foot of the circle, the
 * circle broken where the name crosses it. The Explorer stamp is silver; the
 * Scholar seal is gold, with a second, dashed circle outside the first.
 */
const METAL = {
  /** The Explorer stamp: a muted green, not a metal (Rob, 2026-12-10). */
  green: { ink: "#5d7458", petal: "#b5c7aa", line: "#3d5239" },
  bronze: {
    ink: TIER_METAL.bronze.ink,
    petal: TIER_METAL.bronze.metal,
    line: "#5a3418",
  },
  silver: {
    ink: TIER_METAL.silver.ink,
    petal: TIER_METAL.silver.metal,
    line: "#4a5058",
  },
  gold: {
    ink: TIER_METAL.gold.ink,
    petal: TIER_METAL.gold.metal,
    line: "#5a4220",
  },
} as const;

/** The Explorer's green, for what is drawn round its stamp (the wreath). */
export const STAMP_GREEN = METAL.green;

/** A hand-pressed look: each book's stamp sits 15 to 25 degrees off true, always the same for that book. */
function hash(book: string) {
  let h = 0;
  for (const c of book) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
function stampTilt(book: string) {
  return 15 + (hash(book) % 11);
}

export function BookStamp({
  book,
  label,
  kind = "stamp",
  size = 120,
  face = "fell",
  tilt = kind === "stamp" ? -stampTilt(book) : 0,
  bare = false,
  emblemInk,
  palette,
  disc = false,
  dashed = false,
  emblem = kind === "stamp" ? "globe" : "flower",
  className,
}: {
  book: string;
  /** What the stamp says, if not the book's name (an arc's chapters). */
  label?: string;
  /** globe: the Explorer's globe and sprig; flower: the Scholar's myrtle flower. */
  emblem?: "globe" | "flower";
  /** Draw the one circle dashed (the bronze seal). */
  dashed?: boolean;
  /** Set the design on a cream disc (the Explorer stamp, Rob 2026-12-10). */
  disc?: boolean;
  /** Override the metal's colours (used when pressed into wax). */
  palette?: { ink: string; petal: string; line: string };
  /** stamp: Explorer, silver. seal: Scholar, gold, with a dashed outer circle. */
  kind?: "stamp" | "seal";
  size?: number;
  /** fell: Myrtle's IM Fell serif (the M's face); ui: the plain sans. */
  face?: "fell" | "ui";
  /** Degrees; by default the stamp leans 15 to 25 degrees, the seal sits straight. */
  tilt?: number;
  /** Rings and emblem only, no name: for a seal drawn too small to read. */
  bare?: boolean;
  /** A filter url to press the flower unevenly, as ink; it also prints a little faint. */
  emblemInk?: string;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const m = palette ?? METAL[kind === "seal" ? "gold" : "green"];
  const r = 47;
  // The whole circle from the top, anticlockwise, so the name is centred on
  // the foot and reads upright; long names wrap further up the sides.
  const foot = `M 60 ${60 - r} A ${r} ${r} 0 0 0 60 ${60 + r} A ${r} ${r} 0 0 0 60 ${60 - r}`;
  const name = (
    <textPath href={`#${id}-foot`} startOffset="50%" textAnchor="middle">
      {bare ? "" : (label ?? book).toUpperCase()}
    </textPath>
  );
  const textProps = {
    fontSize: face === "fell" ? 14 : 13,
    letterSpacing: face === "fell" ? 1 : 1.2,
    fontWeight: face === "fell" ? 400 : 600,
    dominantBaseline: "central" as const,
    style: {
      fontFamily:
        face === "fell"
          ? "var(--font-im-fell), Georgia, serif"
          : "var(--font-ui)",
    },
  };
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role="img"
      aria-label={`${label ?? book} ${kind}`}
      className={className}
      style={{
        ...(tilt ? { transform: `rotate(${tilt}deg)` } : {}),
        ...(disc
          ? {
              filter:
                "drop-shadow(0 1px 1px rgba(60,40,10,.18)) drop-shadow(0 3px 6px rgba(60,40,10,.12))",
            }
          : {}),
      }}
    >
      <defs>
        <path id={`${id}-foot`} d={foot} />
        {/* Hide the circle wherever the name crosses it. */}
        <mask id={`${id}-gap`} maskUnits="userSpaceOnUse">
          <rect width="120" height="120" fill="white" />
          <text
            {...textProps}
            fill="black"
            stroke="black"
            strokeWidth={9}
            strokeLinejoin="round"
          >
            {name}
          </text>
          {emblem === "globe" &&
            (
              [
                [GLOBE_FLOWER, FLOWER_GAP],
                [GLOBE_STEM, STEM_GAP],
              ] as const
            ).map(([[cx, cy], r]) => (
              <circle key={cx} cx={cx} cy={cy} r={r} fill="black" />
            ))}
        </mask>
        {/* The sprig stops short of the name. */}
        <mask id={`${id}-words`} maskUnits="userSpaceOnUse">
          <rect width="120" height="120" fill="white" />
          <text
            {...textProps}
            fill="black"
            stroke="black"
            strokeWidth={12}
            strokeLinejoin="round"
          >
            {name}
          </text>
        </mask>
      </defs>
      {disc && (
        <>
          {/* A cream card disc, the same in both themes: it is an object, like the wax. */}
          <circle cx="60" cy="60" r={59} fill="#f6eedd" />
          <circle
            cx="60"
            cy="60"
            r={58.4}
            fill="none"
            stroke="#d9ccb2"
            strokeWidth={0.8}
          />
        </>
      )}
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke={m.ink}
        strokeWidth={1.6}
        strokeDasharray={dashed ? "3.4 2.8" : undefined}
        mask={`url(#${id}-gap)`}
      />
      {kind === "seal" && (
        <circle
          cx="60"
          cy="60"
          r={r + 9.5}
          fill="none"
          stroke={m.ink}
          strokeWidth={1.2}
          strokeDasharray="3 2.6"
        />
      )}
      <text {...textProps} fill={m.ink}>
        {name}
      </text>
      {emblem === "globe" ? (
        <g mask={`url(#${id}-words)`}>
          <Globe id={id} m={m} />
        </g>
      ) : (
        <g
          transform="translate(60 58) scale(1.4)"
          filter={emblemInk}
          opacity={emblemInk ? 0.8 : undefined}
          style={
            {
              "--gilt": m.petal,
              "--flower-line": m.line,
              "--flower-heart": m.line,
            } as CSSProperties
          }
        >
          <Flower />
        </g>
      )}
    </svg>
  );
}

/**
 * Where the sprig lies across the globe, in the stamp's 120×120 space: its
 * flower in a gap cut out of the circle (Rob, 2026-12-10), and
 * its stem run on, with more leaves (Rob, 2026-12-12), so it breaks the circle
 * on the other side as far out as the flower does. The name cuts it where
 * they meet.
 */
/** Where the flower lands, worked out from GLOBE_SPRIG. */
const GLOBE_FLOWER = [94.2, 31.6] as const;
/** Where the stem crosses the circle, worked out from GLOBE_SPRIG and SPRIG_EXTEND. */
const GLOBE_STEM = [20.2, 85.3] as const;
/**
 * The gaps cut in the circle, from each centre. The same room is left between
 * the circle's ends and what shows, at both ends (Rob, 2026-12-12): the
 * flower's petals reach 5.2 from its centre, the stem's line 0.4 either side,
 * and it crosses the circle square on.
 */
const FLOWER_GAP = 8.5;
const STEM_GAP = 0.4 + (FLOWER_GAP - 5.2);
const GLOBE_SPRIG =
  "translate(66 53) rotate(28) scale(0.225) translate(-128 -205)";
/** How far the stem runs on past its foot, in the sprig's own units. */
const SPRIG_EXTEND = 122;

/**
 * The Explorer's emblem (Rob, 2026-12-10): a globe, the whole world of the
 * story, with the myrtle sprig laid across it.
 */
function Globe({
  id,
  m,
}: {
  id: string;
  m: { ink: string; petal: string; line: string };
}) {
  const R = 31;
  return (
    <g transform="translate(60 57)">
      <clipPath id={`${id}-globe`}>
        <circle r={R} />
      </clipPath>
      <circle r={R} fill={m.petal} fillOpacity={0.45} />
      <g
        clipPath={`url(#${id}-globe)`}
        fill="none"
        stroke={m.ink}
        strokeWidth={0.9}
      >
        <ellipse rx={R * 0.45} ry={R} />
        <ellipse rx={R * 0.85} ry={R} />
        <line x1={0} y1={-R} x2={0} y2={R} />
        <line x1={-R} y1={0} x2={R} y2={0} />
        <path d={`M ${-R} ${-R * 0.5} Q 0 ${-R * 0.62} ${R} ${-R * 0.5}`} />
        <path d={`M ${-R} ${R * 0.5} Q 0 ${R * 0.38} ${R} ${R * 0.5}`} />
      </g>
      <circle r={R} fill="none" stroke={m.line} strokeWidth={1.6} />
      <g
        style={
          {
            "--ink": m.line,
            "--page": "#f6eedd",
            "--gilt": m.petal,
            "--flower-line": m.line,
            "--flower-heart": m.line,
          } as CSSProperties
        }
      >
        <SprigPaths
          transform={`translate(-60 -57) ${GLOBE_SPRIG}`}
          extend={SPRIG_EXTEND}
        />
      </g>
    </g>
  );
}

/** The gold design's colours pressed into the red wax. */
const PRESSED = { ink: "#d8b35e", petal: "#d8b35e", line: "#7a5a22" };

import { METAL as TIER_METAL, type Tier } from "@/lib/tiers";
export type SealTier = Tier;

/**
 * The gold Scholar seal (every answer on the book test right) pressed into a
 * blank red wax seal (Gemini Flash, 2026-12-10). Each book always gets the same one of three waxes, turned a
 * little. The waxes are cropped so the pressed disc is centred and 0.58 of
 * the width.
 */
export function WaxSeal({
  book,
  label,
  size = 160,
  className,
}: {
  book: string;
  /** What the seal says, if not the book's name. */
  label?: string;
  size?: number;
  className?: string;
}) {
  const h = hash(book);
  const n = (h % 3) + 1;
  const turn = (h % 40) - 20;
  return (
    <span
      role="img"
      aria-label={`${label ?? book}, gold seal`}
      className={className}
      style={{
        position: "relative",
        display: "inline-block",
        flexShrink: 0,
        width: size,
        height: size,
      }}
    >
      <Image
        src={`/art/seals/wax-red-${n}.webp`}
        alt=""
        width={size}
        height={size}
        style={{
          position: "absolute",
          inset: 0,
          transform: `rotate(${turn}deg)`,
        }}
      />
      <span
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          filter:
            "drop-shadow(0 1px 0 rgba(255,255,255,.28)) drop-shadow(0 -1px 0 rgba(0,0,0,.4))",
        }}
      >
        <BookStamp
          book={book}
          label={label}
          kind="seal"
          size={Math.round(size * 0.57)}
          palette={PRESSED}
        />
      </span>
    </span>
  );
}

/**
 * A book's (or an arc's) award as the reader has it: the red wax seal once a
 * tested book's seal is earned, the silver stamp on cream once a stamp is,
 * and until then a faint one of either to show what is there to earn.
 */
export function BookAward({
  book,
  label,
  tier,
  tested = false,
  earned,
  size,
  tilt,
  bare,
  emblemInk,
  className,
}: {
  book: string;
  label?: string;
  /** No name round the rim, only the rings and flower. */
  bare?: boolean;
  /** A filter url to press the flower unevenly. */
  emblemInk?: string;
  /** Override the stamp's own tilt, e.g. 0 when something else turns it. */
  tilt?: number;
  /** The seal's tier, for a tested book; none for a stamp. */
  tier?: SealTier | null;
  /** A tested book: what there is to earn is a seal, not a stamp. */
  tested?: boolean;
  earned: boolean;
  /** The stamp's width; a seal is drawn a little larger, for its wax rim. */
  size: number;
  className?: string;
}) {
  // The rings climb with the tier (Rob, 2026-12-10): bronze one dashed
  // circle, silver one solid circle, gold solid and dashed, pressed in red
  // wax. Bronze and silver sit on the cream disc in their own metal.
  if (earned && tier === "gold")
    return (
      <WaxSeal
        book={book}
        label={label}
        size={Math.round(size * 1.15)}
        className={className}
      />
    );
  if (tier || tested)
    return (
      <BookStamp
        book={book}
        label={label}
        disc
        emblem="flower"
        dashed={!earned || tier === "bronze"}
        palette={METAL[earned && tier ? tier : "bronze"]}
        size={size}
        tilt={tilt}
        bare={bare}
        emblemInk={emblemInk}
        className={cn(!earned && "opacity-35 grayscale", className)}
      />
    );
  return (
    <BookStamp
      book={book}
      label={label}
      disc
      size={size}
      tilt={tilt}
      bare={bare}
      className={cn(!earned && "opacity-35 grayscale", className)}
    />
  );
}
