// Mock for Rob's request (2026-12-11): the path award, kept in the passport
// theme. Finishing an arc stamps a visa across the foot of its page; stamping
// every step presses a red wax seal, the Myrtle flower in it, on the inside
// back page, and the cover's flower turns gold.

import type { CSSProperties } from "react";
import { Flower } from "@/components/myrtle/brand";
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
export function WaxSeal({
  id,
  label,
  size = 120,
  state = "inked",
}: {
  id: string;
  label: string;
  size?: number;
  state?: "inked" | "empty";
}) {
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
        stroke="#5a130e"
        strokeWidth={0.8}
      />
      <text
        fontSize={6.4}
        letterSpacing={1.3}
        fill="#5a130e"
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
            "--gilt": "#b8463a",
            "--flower-line": "#5a130e",
            "--flower-heart": "#5a130e",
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
