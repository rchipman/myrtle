import type { ReactNode } from "react";

/**
 * Mock (Rob, 2026-12-11): every path gets a passport, every step its own
 * stamp. Frames come from the book stamp and seals: circles plain, dashed and
 * many-lined, diamonds and squares, each with the place and the date and a
 * simple line drawing. Claude draws first; if the drawings don't work, Gemini
 * tries. A place on more than one path shares its drawing. Dev only.
 */

// ---- the line drawings: a 64 by 64 box, strokes only (fills only to hide what's behind)

type Drawing = (paper: string) => ReactNode;

export const DRAWINGS: Record<string, Drawing> = {
  eden: () => (
    <>
      <path d="M22 34 C14 34 12 24 19 21 C18 13 28 9 33 14 C37 8 48 11 47 19 C54 21 53 33 45 33 Z" />
      <path d="M30 33 V50 M35 33 V50 M32.5 33 V27 M32.5 30 L28 26 M32.5 29 L37 25" />
      <circle cx="24" cy="26" r="1.6" fill="currentColor" />
      <circle cx="42" cy="23" r="1.6" fill="currentColor" />
      <circle cx="38" cy="29" r="1.6" fill="currentColor" />
      <path d="M14 50 Q32 47 50 50" />
      <path d="M10 55 Q15 52 20 55 T30 55 T40 55 T50 55" />
      <path d="M16 59.5 Q21 56.5 26 59.5 T36 59.5 T46 59.5" />
    </>
  ),
  babel: () => (
    <>
      <path d="M8 54 H56" />
      <path d="M13 54 V46 H51 V54 M18 46 V38 H46 V46 M23 38 V30 H41 V38 M27 30 V23 H37 V30" />
      <path d="M30 54 L31 30 M34 54 L33 30" />
      <path d="M17 50 H22 M42 50 H47 M22 42 H26 M38 42 H42" />
      <path d="M29.5 23 L30.5 19 M34.5 23 L33.5 18" />
      <path d="M43 15 q2.5 -4.5 7 -1.5 q4.5 -1.5 5.5 3 H43 Z" />
    </>
  ),
  moriah: () => (
    <>
      <path d="M6 55 L24 30 L30 37 L36 28 L58 55" />
      <path d="M31 28 H41 V21 H31 Z M31 24.5 H41 M36 21 V24.5" />
      <path d="M36 19 C33 15 35 12 36 8 C38 12 40 15 36 19 Z" />
      <path d="M42 48 q3 -5 6 0 q3 -5 6 0" />
      <path d="M47 43 a3 3 0 1 1 3.5 3" />
    </>
  ),
  peniel: () => (
    <>
      <path d="M22 39 A10 10 0 0 1 42 39" />
      <path d="M19.8 35.6 L15.1 33.8 M23.6 30 L20.4 26.2 M32 27 V22 M40.4 30 L43.6 26.2 M44.2 35.6 L48.9 33.8" />
      <path d="M6 43 Q18 36 30 41 Q42 36 58 42" />
      <path d="M8 50 Q14 47 20 50 T32 50 T44 50 T56 50" />
      <path d="M12 55.5 Q18 52.5 24 55.5 T36 55.5 T48 55.5" />
    </>
  ),
  egypt: () => (
    <>
      <path d="M7 51 L21 30 L35 51 Z M21 30 L25 51" />
      <path d="M46 40 L40 21 M46 40 L44 19 M46 40 L48 19 M46 40 L52 21 M46 40 L42 51 M46 40 L46 52 M46 40 L50 51" />
      <path d="M42.5 40 H49.5" />
      <path d="M40 21 l-1.2 -4 M44 19 v-4.2 M48 19 v-4.2 M52 21 l1.2 -4" />
      <path d="M6 57 Q12 54 18 57 T30 57 T42 57 T56 57" />
    </>
  ),
  horeb: (paper) => (
    <>
      <path d="M10 55 H54" />
      <path
        d="M18 52 C12 50 12 43 18 41 C17 35 25 32 29 36 C32 31 40 32 41 37 C47 36 51 43 47 47 C51 51 46 55 42 52 Z"
        fill={paper}
      />
      <path d="M24 37 C21 31 24 27 25 22 C28 27 30 31 27 37" />
      <path d="M33 34 C30 26 33 21 34 13 C38 20 40 27 36 34" />
      <path d="M41 37 C39 32 41 29 43 25 C46 30 46 34 44 37" />
      <path d="M22 46 q3 -2 5 0 M34 45 q3 -2 5 0" />
    </>
  ),
  sea: () => (
    <>
      <path d="M6 56 H58" />
      <path d="M8 56 V30 C8 22 17 20 18 27 C19 31 15 32 14 29 M18 28 V56" />
      <path d="M56 56 V30 C56 22 47 20 46 27 C45 31 49 32 50 29 M46 28 V56" />
      <path d="M9 38 Q12.5 36 16 38 M9 46 Q12.5 44 16 46 M48 38 Q51.5 36 55 38 M48 46 Q51.5 44 55 46" />
      <path d="M32 56 V26" strokeDasharray="2.5 3" />
      <path d="M29 30 L32 25 L35 30" />
    </>
  ),
  sinai: (paper) => (
    <>
      <path d="M4 52 L20 30 L28 38 L36 25 L60 52" />
      <path d="M17 57 V41 a6.5 6.5 0 0 1 13 0 V57 Z" fill={paper} />
      <path d="M34 57 V41 a6.5 6.5 0 0 1 13 0 V57 Z" fill={paper} />
      <path d="M20.5 45 H26.5 M20.5 49 H26.5 M20.5 53 H26.5 M37.5 45 H43.5 M37.5 49 H43.5 M37.5 53 H43.5" />
    </>
  ),
  moab: () => (
    <>
      <path d="M6 55 Q30 52 58 55" />
      <path d="M9 54 L23 33 L37 54 M23 33 V40 M19 54 L23 44 L27 54" />
      <path d="M21 33 L23 29 L25 33" />
      <path d="M47 53 C43 47 51 43 47 37 C43 31 51 27 47 21 C45 17 49 13 52 15" />
      <path d="M53 50 C50 46 55 43 53 39" />
    </>
  ),
  uz: () => (
    <>
      <path d="M11 13 C20 18 44 9 53 14" />
      <path d="M15 21 C24 26 41 17 49 22" />
      <path d="M20 29 C27 33 38 26 44 30" />
      <path d="M24 37 C29 40 35 35 40 38" />
      <path d="M28 44 C30 46 34 43 36 45" />
      <path d="M31 50 L32 54" />
      <path d="M8 57 H56" />
    </>
  ),
};

// ---- a stamp, in the book stamp's hand: IM Fell capitals, thin lines, the
// ring broken where the words cross it

export type Frame =
  "circle" | "dashed" | "rings" | "seal" | "diamond" | "square";
export type State = "inked" | "ghost" | "empty";

export const INK = {
  green: "#5d7458",
  bronze: "#7c4f2c",
  blue: "#3f5a80",
  red: "#8e3b33",
  silver: "#6c737c",
  violet: "#5f4f80",
  gold: "#8a6a2c",
} as const;

export const PAPER = "#f6eedd";

export function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function Stamp({
  id,
  place,
  date,
  drawing,
  frame = "circle",
  ink = INK.green,
  state = "inked",
  size = 132,
}: {
  id: string;
  place: string;
  date: string;
  drawing: keyof typeof DRAWINGS;
  frame?: Frame;
  ink?: string;
  state?: State;
  size?: number;
}) {
  const uid = `st-${id}`;
  const h = hash(id);
  const tilt = state === "empty" ? 0 : -6 - (h % 9);
  const color = state === "ghost" ? "#b3ab9c" : ink;
  const round =
    frame === "circle" ||
    frame === "dashed" ||
    frame === "rings" ||
    frame === "seal";
  const face = {
    fill: color,
    stroke: "none",
    textAnchor: "middle" as const,
    style: { fontFamily: "var(--font-im-fell), Georgia, serif" },
  };
  const placeText = { ...face, fontSize: 14, letterSpacing: 1 };
  const dateText = { ...face, fontSize: 10, letterSpacing: 0.8 };

  // The outline, also used for the empty space.
  const r = 47;
  const outline = round ? (
    <circle
      cx="60"
      cy="60"
      r={frame === "seal" ? r + 9.5 : r + (frame === "rings" ? 9 : 0)}
    />
  ) : frame === "diamond" ? (
    <path d="M60 3 L117 60 L60 117 L3 60 Z" />
  ) : (
    <rect x="8" y="8" width="104" height="104" rx="6" />
  );

  if (state === "empty")
    return (
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        aria-label={`${place}: not reached yet`}
      >
        <g
          fill="none"
          stroke="#c4bba9"
          strokeWidth={1.2}
          strokeDasharray="3 3.5"
        >
          {outline}
        </g>
        <text
          x="60"
          y="64"
          textAnchor="middle"
          fill="#b3a993"
          fontSize={place.length > 9 ? 10 : 13}
          letterSpacing={1}
          style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
        >
          {place}
        </text>
      </svg>
    );

  let rings: ReactNode;
  let words: ReactNode;
  let art = { x: 60, y: 60, s: 0.9 };
  if (round) {
    // Place along the top, date along the foot, both reading upright.
    const top = `M ${60 - r} 60 A ${r} ${r} 0 0 1 ${60 + r} 60`;
    const foot = `M ${60 - r} 60 A ${r} ${r} 0 0 0 ${60 + r} 60`;
    const text = (fill: string, stroke?: number) => (
      <>
        <text
          {...placeText}
          fill={fill}
          {...(stroke ? { stroke: fill, strokeWidth: stroke } : {})}
          dominantBaseline="central"
        >
          <textPath href={`#${uid}-top`} startOffset="50%">
            {place}
          </textPath>
        </text>
        <text
          {...dateText}
          fill={fill}
          {...(stroke ? { stroke: fill, strokeWidth: stroke } : {})}
          dominantBaseline="central"
        >
          <textPath href={`#${uid}-foot`} startOffset="50%">
            {date.toUpperCase()}
          </textPath>
        </text>
      </>
    );
    words = (
      <>
        <defs>
          <path id={`${uid}-top`} d={top} />
          <path id={`${uid}-foot`} d={foot} />
          <mask id={`${uid}-gap`} maskUnits="userSpaceOnUse">
            <rect width="120" height="120" fill="white" />
            {text("black", 9)}
          </mask>
        </defs>
        {text(color)}
      </>
    );
    const main = (
      <circle
        cx="60"
        cy="60"
        r={r}
        strokeDasharray={frame === "dashed" ? "3.4 2.8" : undefined}
        mask={`url(#${uid}-gap)`}
      />
    );
    rings =
      frame === "rings" ? (
        <>
          {main}
          <circle cx="60" cy="60" r={r + 9} strokeWidth={1.2} />
          <circle cx="60" cy="60" r={r + 11.5} strokeWidth={0.8} />
          <circle cx="60" cy="60" r={r - 9} strokeWidth={0.8} />
        </>
      ) : frame === "seal" ? (
        <>
          {main}
          <circle
            cx="60"
            cy="60"
            r={r + 9.5}
            strokeWidth={1.2}
            strokeDasharray="3 2.6"
          />
        </>
      ) : (
        main
      );
    art = { x: 60, y: 60, s: frame === "rings" ? 0.95 : 1.05 };
  } else {
    const diamond = frame === "diamond";
    const fit = (n: number, max: number) =>
      n > max
        ? { textLength: max * 6.4, lengthAdjust: "spacingAndGlyphs" as const }
        : {};
    words = diamond ? (
      <>
        {/* A band across the middle carries the place; the date sits below. */}
        <text {...placeText} x="60" y="64.5" {...fit(place.length, 9)}>
          {place}
        </text>
        <text {...dateText} fontSize={8} x="60" y="84" {...fit(date.length, 9)}>
          {date.toUpperCase()}
        </text>
      </>
    ) : (
      <>
        <text {...placeText} x="60" y="28">
          {place}
        </text>
        <text {...dateText} x="60" y="100" {...fit(date.length, 13)}>
          {date.toUpperCase()}
        </text>
      </>
    );
    rings = diamond ? (
      <>
        <path d="M60 3 L117 60 L60 117 L3 60 Z" />
        <path
          d="M60 10 L110 60 L60 110 L10 60 Z"
          strokeWidth={0.8}
          strokeDasharray="2.6 2.2"
        />
        <path d="M14 52 H106 M14 70 H106" strokeWidth={1.1} />
      </>
    ) : (
      <>
        <rect x="8" y="8" width="104" height="104" rx="6" />
        <rect x="13" y="13" width="94" height="94" rx="3" strokeWidth={0.8} />
        <path
          d="M24 36 H96 M24 89 H96"
          strokeWidth={0.8}
          strokeDasharray="2.6 2.2"
        />
      </>
    );
    art = diamond ? { x: 60, y: 32, s: 0.56 } : { x: 60, y: 62, s: 0.8 };
  }

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role="img"
      aria-label={`${place} stamp, ${date}`}
      style={{
        transform: `rotate(${tilt}deg)`,
        opacity: state === "ghost" ? 0.6 : 1,
      }}
    >
      <g
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color }}
      >
        {rings}
        {words}
        <g
          transform={`translate(${art.x - 32 * art.s} ${art.y - 32 * art.s}) scale(${art.s})`}
          strokeWidth={1.9}
        >
          {DRAWINGS[drawing](PAPER)}
        </g>
      </g>
    </svg>
  );
}
