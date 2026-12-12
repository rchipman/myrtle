// Mock for Rob's request (2026-12-11): the path award, kept in the passport
// theme. Finishing an arc stamps a visa across the foot of its page; stamping
// every step presses the path stamp on the inside back page and the cover's
// flower turns gold; in Scholar mode a red wax seal on a ribbon then goes on
// the cover, gilded bronze, silver or gold by how the reviews went.

import type { CSSProperties } from "react";
import { Flower } from "@/components/myrtle/brand";
import { BookAward } from "@/components/myrtle/book-stamp";
import { hash, InkTransfer } from "./stamp";

const FELL = { fontFamily: "var(--font-im-fell), Georgia, serif" };
const SANS = { fontFamily: "var(--font-geist), system-ui, sans-serif" };

/**
 * An arc's visa: a wide, formal entry stamp with a double rule, the arc's
 * numeral in a roundel, ADMITTED and the arc's name. Empty, a dashed outline.
 */
export function Visa({
  id,
  n,
  title,
  ink,
  state = "inked",
}: {
  id: string;
  n: string;
  title: string;
  ink: string;
  state?: "inked" | "empty";
}) {
  const w = 220;
  const h = 80;
  if (state === "empty")
    return (
      <svg
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        aria-label="Arc visa, not yet stamped"
      >
        <rect
          x={2}
          y={2}
          width={w - 4}
          height={h - 4}
          rx={4}
          fill="none"
          stroke="#c2b391"
          strokeDasharray="4 3"
        />
        <text
          x={w / 2}
          y={h / 2 + 4}
          textAnchor="middle"
          fontSize={11}
          fill="#a3967a"
          style={SANS}
        >
          Arc visa
        </text>
      </svg>
    );
  const tilt = (hash(id) % 2 ? 1 : -1) * (1.5 + (hash(id) % 3));
  // The title sits between the roundel and the right rule. IM Fell caps at
  // 12px run about 8.4px a letter; a title too long for one line is broken
  // into two lines as even as can be, and a line still too long is squeezed.
  const room = w - 84;
  const cx = (64 + w - 14) / 2;
  const fits = (t: string) => t.length * 8.4 <= room;
  const lines = fitLines(title.toUpperCase(), fits);
  const mid = h / 2 + 1;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      aria-label={`Arc ${n} visa: ${title}, admitted`}
      style={{ transform: `rotate(${tilt}deg)`, opacity: 0.9 }}
    >
      <InkTransfer id={`${id}-ink`} seed={hash(id)} />
      <g filter={`url(#${id}-ink)`}>
        <g fill="none" stroke={ink}>
          <rect
            x={2}
            y={2}
            width={w - 4}
            height={h - 4}
            rx={4}
            strokeWidth={2.4}
          />
          <rect
            x={6.5}
            y={6.5}
            width={w - 13}
            height={h - 13}
            rx={2}
            strokeWidth={0.9}
          />
          <circle cx={36} cy={h / 2} r={20} strokeWidth={1.4} />
          <circle
            cx={36}
            cy={h / 2}
            r={16.5}
            strokeWidth={0.7}
            strokeDasharray="1.6 1.6"
          />
          <path
            d={`M64 22 H${w - 14} M64 ${h - 21} H${w - 14}`}
            strokeWidth={0.7}
          />
        </g>
        <g fill={ink} textAnchor="middle">
          <text x={36} y={h / 2 + 6} fontSize={17} style={FELL}>
            {n}
          </text>
          <text
            x={cx}
            y={17}
            fontSize={7.5}
            letterSpacing={3}
            fontWeight={600}
            style={SANS}
          >
            ADMITTED
          </text>
          {lines.map((t, i) => (
            <text
              key={t}
              x={cx}
              y={mid + 4.5 + (i - (lines.length - 1) / 2) * 13}
              fontSize={12}
              letterSpacing={0.5}
              style={FELL}
              {...(fits(t)
                ? {}
                : { textLength: room, lengthAdjust: "spacingAndGlyphs" })}
            >
              {t}
            </text>
          ))}
          <text
            x={cx}
            y={h - 11}
            fontSize={6.5}
            letterSpacing={1.6}
            fontWeight={500}
            style={SANS}
          >
            ARC {n} · THE WHOLE STORY
          </text>
        </g>
      </g>
    </svg>
  );
}

/** One line if it fits, else two lines split at the most even space. */
function fitLines(t: string, fits: (t: string) => boolean): string[] {
  if (fits(t)) return [t];
  const words = t.split(" ");
  let best = [t];
  let worst = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const m = Math.max(a.length, b.length);
    if (m < worst) [worst, best] = [m, [a, b]];
  }
  return best;
}

/** A wobbly round edge for the wax, the same every time for a given seed. */
function blob(r: number, seed: number) {
  const pts: string[] = [];
  const n = 36;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob =
      Math.sin(a * 3 + seed) * 1.6 +
      Math.sin(a * 7 + seed * 2) * 1.1 +
      Math.sin(a * 11 + seed * 3) * 0.6;
    const rr = r + wob;
    pts.push(
      `${(60 + rr * Math.cos(a)).toFixed(1)} ${(60 + rr * Math.sin(a)).toFixed(1)}`,
    );
  }
  return `M${pts.join(" L")} Z`;
}

/**
 * The red wax seal for a finished path: a poured, uneven disc with a pressed
 * rim, the path's name round the ring and the Myrtle flower raised in the
 * middle. Empty, a dashed circle waiting for it.
 */
export type SealTier = "bronze" | "silver" | "gold";

/**
 * What is rubbed into the pressed wax for each Scholar tier, and its rings,
 * in the book seals' order: bronze one dashed ring, silver one solid ring,
 * gold a solid ring inside a dashed one.
 */
const GILD: Record<SealTier, { metal: string; deep: string }> = {
  bronze: { metal: "#c08a5a", deep: "#7c4f2c" },
  silver: { metal: "#d3d7dc", deep: "#7d848c" },
  gold: { metal: "#e0bd66", deep: "#8a6a2c" },
};

export function WaxSeal({
  id,
  label,
  size = 120,
  state = "inked",
  tier,
}: {
  id: string;
  label: string;
  size?: number;
  state?: "inked" | "empty";
  /** A Scholar tier gilds the pressed design; without one it is plain wax. */
  tier?: SealTier;
}) {
  const gild = tier ? GILD[tier] : null;
  const press = gild?.deep ?? "#5a130e";
  if (state === "empty")
    return (
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        aria-label="Path seal, not yet pressed"
      >
        <circle
          cx={60}
          cy={60}
          r={46}
          fill="none"
          stroke="#c2b391"
          strokeDasharray="4 3"
        />
        <text
          x={60}
          y={64}
          textAnchor="middle"
          fontSize={11}
          fill="#a3967a"
          style={SANS}
        >
          Seal
        </text>
      </svg>
    );
  const uid = `wax-${id}`;
  const ringText = `${label.toUpperCase()} · MYRTLE · `;
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      aria-label={`${label}: sealed`}
    >
      <defs>
        <radialGradient id={`${uid}-g`} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#c0473a" />
          <stop offset=".55" stopColor="#9a2c22" />
          <stop offset="1" stopColor="#6e1a13" />
        </radialGradient>
        <radialGradient id={`${uid}-in`} cx="60%" cy="65%" r="70%">
          <stop offset="0" stopColor="#a8352a" />
          <stop offset="1" stopColor="#7c1f17" />
        </radialGradient>
        <path
          id={`${uid}-ring`}
          d="M60 60 m-27 0 a27 27 0 1 1 54 0 a27 27 0 1 1 -54 0"
        />
      </defs>
      {/* shadow on the paper, the poured wax, and a spill at the edge */}
      <path
        d={blob(47, 1.3)}
        fill="rgba(60,20,10,.25)"
        transform="translate(1.5 2.5)"
      />
      <path d={blob(47, 1.3)} fill={`url(#${uid}-g)`} />
      <ellipse cx={101} cy={86} rx={6} ry={4.5} fill={`url(#${uid}-g)`} />
      <ellipse cx={22} cy={30} rx={3.5} ry={3} fill="#8e2a20" />
      {/* the pressed die: a sunk disc with a raised rim */}
      <circle cx={60} cy={60} r={36} fill={`url(#${uid}-in)`} />
      <circle
        cx={60}
        cy={60}
        r={36}
        fill="none"
        stroke="#5a130e"
        strokeWidth={1.6}
      />
      <circle
        cx={60}
        cy={60}
        r={37.5}
        fill="none"
        stroke="rgba(255,190,170,.3)"
        strokeWidth={1}
      />
      <circle
        cx={60}
        cy={60}
        r={20}
        fill="none"
        stroke={gild?.metal ?? "#5a130e"}
        strokeWidth={tier ? 1.3 : 0.8}
        strokeDasharray={tier === "bronze" ? "3 2.2" : undefined}
      />
      {tier === "gold" && (
        <circle
          cx={60}
          cy={60}
          r={23.5}
          fill="none"
          stroke={gild?.metal}
          strokeWidth={1.1}
          strokeDasharray="3 2.2"
        />
      )}
      <text
        fontSize={6.4}
        letterSpacing={1.3}
        fill={gild?.metal ?? "#5a130e"}
        fontWeight={600}
        style={SANS}
      >
        <textPath href={`#${uid}-ring`} startOffset="0">
          {ringText}
        </textPath>
      </text>
      <g
        transform="translate(60 60) scale(.72)"
        style={
          {
            "--gilt": gild?.metal ?? "#b8463a",
            "--flower-line": press,
            "--flower-heart": press,
            filter: "drop-shadow(-.6px -.6px 0 rgba(255,200,180,.35))",
          } as CSSProperties
        }
      >
        <Flower />
      </g>
      {/* light catching the top of the wax */}
      <path
        d="M24 46 Q32 22 58 17"
        fill="none"
        stroke="rgba(255,225,210,.35)"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * The wax seal on the passport's cover, hung on a ribbon: two swallow-tailed
 * tails coming out from under it in the tier's colour. Earned in Scholar
 * mode: only every review answer right (gold) gets the red wax; bronze and
 * silver get the book seal's plain cream disc.
 */
/** The ribbon takes the tier's colour. */
const RIBBON: Record<SealTier, { dark: string; light: string; edge: string }> =
  {
    bronze: { dark: "#6a4222", light: "#a8703f", edge: "#4a2c14" },
    silver: { dark: "#7d848c", light: "#c9ced4", edge: "#5a6068" },
    gold: { dark: "#94722c", light: "#dcb862", edge: "#6e5220" },
  };

export function RibbonSeal({
  id,
  label,
  tier,
  size = 76,
}: {
  id: string;
  label: string;
  tier: SealTier;
  size?: number;
}) {
  const tail = (flip: 1 | -1) => {
    // a tail 0..1 wide, hanging down and out from the seal's centre
    const a = (flip * 22 * Math.PI) / 180;
    const len = 0.95;
    const w = 0.17;
    const dx = Math.sin(a);
    const dy = Math.cos(a);
    const nx = dy * w;
    const ny = -dx * w;
    const ex = 0.5 + dx * len;
    const ey = 0.5 + dy * len;
    const p = (x: number, y: number) =>
      `${(x * 100).toFixed(1)} ${(y * 100).toFixed(1)}`;
    return [
      `M${p(0.5 + nx, 0.5 + ny)}`,
      `L${p(ex + nx, ey + ny)}`,
      `L${p(ex - dx * 0.12, ey - dy * 0.12)}`,
      `L${p(ex - nx, ey - ny)}`,
      `L${p(0.5 - nx, 0.5 - ny)} Z`,
    ].join(" ");
  };
  return (
    <div
      className="relative"
      style={{ width: size, height: size * 1.55 }}
      role="img"
      aria-label={`${label}: sealed, ${tier}`}
    >
      <svg
        viewBox="0 0 100 155"
        width={size}
        height={size * 1.55}
        className="absolute inset-0"
        aria-hidden
      >
        <defs>
          <linearGradient id={`${id}-rb`} x1="0" x2="1">
            <stop offset="0" stopColor={RIBBON[tier].dark} />
            <stop offset=".5" stopColor={RIBBON[tier].light} />
            <stop offset="1" stopColor={RIBBON[tier].dark} />
          </linearGradient>
        </defs>
        {([-1, 1] as const).map((f) => (
          <g key={f}>
            <path
              d={tail(f)}
              fill="rgba(0,0,0,.35)"
              transform="translate(1.5 2)"
            />
            <path
              d={tail(f)}
              fill={`url(#${id}-rb)`}
              stroke={RIBBON[tier].edge}
              strokeWidth={0.9}
              strokeOpacity={0.7}
            />
          </g>
        ))}
      </svg>
      <div className="absolute left-0 top-0">
        {tier === "gold" ? (
          <WaxSeal id={id} label={label} size={size} tier={tier} />
        ) : (
          // bronze and silver: the book seal's plain cream disc
          <div
            className="grid place-items-center"
            style={{
              width: size,
              height: size,
              filter: "drop-shadow(1px 2px 1.5px rgba(0,0,0,.35))",
            }}
          >
            <BookAward
              book={id}
              label={label}
              tier={tier}
              tested
              earned
              size={Math.round(size * 0.84)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/** A point on a circle round the stamp's centre, 0° at the top, clockwise. */
function at(r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return `${(60 + r * Math.sin(a)).toFixed(2)} ${(60 - r * Math.cos(a)).toFixed(2)}`;
}

/**
 * The stamp for a finished path (Rob, 2026-12-11): the Myrtle flower, the
 * path's name over the top in the Myrtle serif, PATH COMPLETE along the foot
 * in sans, inside a solid, a dashed and a solid ring.
 */
export function PathStamp({
  id,
  name,
  ink,
  size = 140,
  state = "inked",
}: {
  id: string;
  name: string;
  ink: string;
  size?: number;
  state?: "inked" | "empty";
}) {
  if (state === "empty")
    return (
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        aria-label={`${name}: path not yet complete`}
      >
        <circle
          cx={60}
          cy={60}
          r={56}
          fill="none"
          stroke="#c2b391"
          strokeDasharray="4 3"
        />
        <text
          x={60}
          y={64}
          textAnchor="middle"
          fontSize={10}
          fill="#a3967a"
          style={SANS}
        >
          Path stamp
        </text>
      </svg>
    );
  const uid = `path-${id}`;
  const h = hash(id);
  const tilt = (h % 17) - 8;
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      aria-label={`${name}: path complete`}
    >
      <InkTransfer id={`${uid}-ink`} seed={h} />
      <defs>
        {/* the name rides over the top; the foot line reads along the bottom */}
        <path
          id={`${uid}-top`}
          d={`M${at(38, -112)} A38 38 0 1 1 ${at(38, 112)}`}
        />
        <path
          id={`${uid}-foot`}
          d={`M${at(45.5, -122)} A45.5 45.5 0 0 0 ${at(45.5, 122)}`}
        />
      </defs>
      <g
        filter={`url(#${uid}-ink)`}
        transform={`rotate(${tilt} 60 60)`}
        fill="none"
        stroke={ink}
      >
        <circle cx={60} cy={60} r={57} strokeWidth={2.2} />
        <circle
          cx={60}
          cy={60}
          r={53.3}
          strokeWidth={1.1}
          strokeDasharray="3.2 2.4"
        />
        <circle cx={60} cy={60} r={49.6} strokeWidth={1.4} />
        <text
          fill={ink}
          stroke="none"
          fontSize={11.5}
          letterSpacing={1}
          textAnchor="middle"
          style={FELL}
        >
          <textPath href={`#${uid}-top`} startOffset="50%">
            {name.toUpperCase()}
          </textPath>
        </text>
        <text
          fill={ink}
          stroke="none"
          fontSize={6.6}
          letterSpacing={1.6}
          fontWeight={600}
          textAnchor="middle"
          style={SANS}
        >
          <textPath href={`#${uid}-foot`} startOffset="50%">
            PATH COMPLETE
          </textPath>
        </text>
        <circle cx={60 - 34} cy={60 + 21} r={1.2} fill={ink} stroke="none" />
        <circle cx={60 + 34} cy={60 + 21} r={1.2} fill={ink} stroke="none" />
        <g
          transform="translate(60 59) scale(1.05)"
          style={
            {
              "--gilt": "transparent",
              "--flower-line": ink,
              "--flower-heart": ink,
            } as CSSProperties
          }
        >
          <Flower />
        </g>
      </g>
    </svg>
  );
}
