"use client";
/**
 * A deep dive's award, its weaving (dive-folio-look, Rob picked mock C,
 * 2026-12-28). A loom with the dive's name on its beam and bare threads; each
 * sitting finished weaves one band with that sitting's own sign, in the
 * dive's dye. The last one takes the cloth off the loom, hung from its rod
 * with gold thread and a fringe; every question right sews on the gold
 * diamond, the dive's journey award. All drawn here in code: the signs and
 * dyes are in lib/weaving.ts, and each dive names its own in its file.
 *
 * Where the reader stands comes from weavingStanding (lib/progress/weaving.ts).
 */
import dynamic from "next/dynamic";
import { useId, useRef } from "react";
import type { WeavingView } from "@/lib/content/dive-weaving";
import { useProgress } from "@/lib/progress/hooks";
import { weavingStanding, type WeavingStanding } from "@/lib/progress/weaving";
import { quizScore } from "@/lib/progress/rules";
import type { DiveSectionRef } from "@/components/deep-dive/dive-progress";
import { FoilSheen } from "@/components/progress/foil-sheen";
import { cn } from "@/lib/cn";
import {
  LOOM,
  WEAVING_DYES,
  WEAVING_SIGNS,
  type WeavingSign,
} from "@/lib/weaving";
import { woodGrain, type Plank } from "@/lib/wood-grain";
import { useWeavingMoment } from "./use-weaving-moment";

/** Loaded only when a weaving is finished, so its code stays off the page. */
const WeavingCelebration = dynamic(() =>
  import("@/components/progress/weaving-celebration").then(
    (m) => m.WeavingCelebration,
  ),
);

/** Where the reader stands on a dive's weaving; null until progress loads. */
export function useWeavingStanding(view: WeavingView): WeavingStanding | null {
  const progress = useProgress();
  return progress ? weavingStanding(progress, view) : null;
}

/** The part of the drawing shown: from just above the beam to below the posts. */
const VIEW = { y: 18, w: 300, h: 342 };
/** The cloth in that drawing: its corner, width and full height. */
const CLOTH = { x: 54, y: 58, w: 192, h: 232 };
/** The wood: the beam, with its one knot, and the two posts. */
const BEAM: Plank = {
  ...{ x: 14, y: 26, w: 272, h: 30 },
  along: "x",
  seed: 11,
  knot: 0.17,
};
const POSTS: Plank[] = [25, 265].map((left, i) => ({
  ...{ x: left, y: 40, w: 10, h: 314 },
  along: "y",
  seed: 5 + i,
}));
const STITCH = 4;
const SIGNS_ACROSS = 4;

/** One sign, repeated across a band whose top is at y, as a single path. */
function signPath(sign: WeavingSign, y: number, height: number): string {
  const step = CLOTH.w / SIGNS_ACROSS;
  const c = Math.min(STITCH, (height - 16) / 9);
  const [left, top] = [(step - 9 * c) / 2, y + (height - 9 * c) / 2];
  let d = "";
  for (let k = 0; k < SIGNS_ACROSS; k++)
    WEAVING_SIGNS[sign].forEach((row, r) => {
      for (const run of row.matchAll(/#+/g)) {
        const [x, w] = [
          CLOTH.x + k * step + left + run.index * c,
          run[0].length * c,
        ];
        // a hair taller than its row, so no line shows between rows
        d += `M${x} ${top + r * c}h${w}v${c + 0.2}h${-w}Z`;
      }
    });
  return d;
}

function Diamond({
  r,
  fill,
  stroke,
}: {
  r: number;
  fill: string;
  stroke: string;
}) {
  const [x, y] = [CLOTH.x + CLOTH.w / 2, CLOTH.y + CLOTH.h / 2];
  return (
    <path
      d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`}
      fill={fill}
      stroke={stroke}
      strokeWidth="1.6"
    />
  );
}

/** A piece of wood's grain, over its colour. */
function Grain({ plank }: { plank: Plank }) {
  const g = woodGrain(plank);
  return (
    <g fill="none" strokeLinecap="round" data-grain>
      <path
        d={g.dark}
        stroke={LOOM.grainDark}
        strokeOpacity=".5"
        strokeWidth=".7"
      />
      <path
        d={g.light}
        stroke={LOOM.grainLight}
        strokeOpacity=".32"
        strokeWidth=".7"
      />
      {g.knot && (
        <path
          d={g.knot}
          fill={LOOM.grainDark}
          fillOpacity=".25"
          stroke={LOOM.grainDark}
          strokeOpacity=".6"
          strokeWidth=".8"
        />
      )}
    </g>
  );
}

/** A weaving partway through its making, while it is woven before the reader. */
export type WeavingPlay = {
  /** The sittings whose bands are being woven, in turn; the rest are done. */
  weaving: string[];
  /** How many of those are woven so far, a part of one counting (0.5). */
  grown: number;
  /** The loom gone from around it, the cloth hanging from its rod. */
  off: boolean;
  /** Its thread turned gold, with the fringe and the rod's caps. */
  gold: boolean;
  diamond: boolean;
};

/** Rows of stitches a band is woven in, one at a time. */
export const BAND_ROWS = 9;

/** One weaving, drawn at the width its container gives it. */
export function DiveWeaving({
  view,
  standing,
  play,
  className,
}: {
  view: WeavingView;
  standing: WeavingStanding | null;
  /** Draws it at this moment of its making instead, easing from one to the next. */
  play?: WeavingPlay;
  className?: string;
}) {
  const id = `weaving-${useId().replace(/[^a-zA-Z0-9-]/g, "")}`;
  const dye = WEAVING_DYES[view.dye];
  const total = view.sittings.length;
  const offLoom = play ? play.off : !!standing?.offLoom;
  const gold = play ? play.gold : offLoom;
  const diamond = play ? play.diamond : !!standing?.diamond;
  const ease = (what: string) =>
    play ? { transition: `${what} .7s ease-in-out` } : undefined;
  /** Drawn from the start while it plays, and shown when its time comes. */
  const fade = (shown: boolean) =>
    play ? { opacity: shown ? 1 : 0, ...ease("opacity") } : undefined;
  // a band for each sitting finished, in the dive's order; a sitting done
  // out of turn closes up, as a loom leaves no gap
  const woven = view.sittings.filter((_, i) => standing?.finished[i]);
  const { x, y, w, h } = CLOTH;
  const band = h / total;
  const foot = y + woven.length * band;
  /** How much of each band is woven: all of it, unless it is playing. */
  const parts = woven.map((s) => {
    const turn = play ? play.weaving.indexOf(s.id) : -1;
    return play && turn >= 0 ? Math.max(0, Math.min(1, play.grown - turn)) : 1;
  });
  const open = parts.findIndex((p) => p < 1);
  /** Where bare thread first shows: the cloth's foot, or a band being woven. */
  const edge = open < 0 ? foot : y + (open + parts[open]) * band;
  const toCome = open < 0 ? woven.length : open;
  const label = !standing
    ? `${view.name}'s weaving`
    : standing.offLoom
      ? `${view.name}'s weaving: finished, off the loom${standing.diamond ? ", every question right" : ""}`
      : `${view.name}'s weaving: ${standing.done} of ${standing.total} bands woven`;
  return (
    <div
      role="img"
      aria-label={label}
      data-weaving={offLoom ? "finished" : "loom"}
      className={cn(
        "relative w-full",
        // hung from its rod, a little askew
        play && "origin-top transition-transform duration-700",
        offLoom && "origin-top -rotate-2",
        className,
      )}
    >
      <svg
        viewBox={`0 ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        aria-hidden
        className="block h-auto w-full overflow-visible"
      >
        <defs>
          <pattern
            id={`${id}-stitch`}
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 1H2M2 3H4"
              stroke={LOOM.stitchDark}
              strokeOpacity=".17"
            />
            <path
              d="M0 2H2M2 0H4"
              stroke={LOOM.stitchLight}
              strokeOpacity=".13"
            />
          </pattern>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
            {LOOM.wood.map((c, i) => (
              <stop key={c} offset={i / 2} stopColor={c} />
            ))}
          </linearGradient>
          {open >= 0 && (
            <clipPath id={`${id}-woven`}>
              {/* room at the top and sides for the cloth's shadow */}
              <rect x={x - 20} y={y - 20} width={w + 40} height="20" />
              {parts.map((p, i) => (
                <rect
                  key={woven[i].id}
                  x={x - 20}
                  y={y + i * band}
                  width={w + 40}
                  height={p * band}
                />
              ))}
            </clipPath>
          )}
        </defs>

        {(play || !offLoom) && (
          <g style={fade(!offLoom)}>
            {POSTS.map((p) => (
              <g key={p.x}>
                <rect
                  x={p.x}
                  y={p.y}
                  width={p.w}
                  // the grain stops short of the rounded foot
                  height={p.h + 3}
                  rx="5"
                  fill={LOOM.post}
                />
                <Grain plank={p} />
              </g>
            ))}
            {/* the bare threads, each with its shaded side */}
            <path
              d={Array.from(
                { length: 33 },
                (_, i) => `M${x + i * 6} ${edge}V318`,
              ).join("")}
              stroke={dye.plain}
              strokeWidth="1.7"
            />
            <path
              d={Array.from(
                { length: 33 },
                (_, i) => `M${x + 1 + i * 6} ${edge}V318`,
              ).join("")}
              stroke={LOOM.threadShade}
              strokeOpacity=".5"
              strokeWidth=".8"
            />
            {/* where each band to come will end; the wool is too dark to
                show between the threads on Ink, the edging isn't */}
            {(
              [
                [dye.wool, ".7", "ink:hidden"],
                [dye.edge, "1", "hidden ink:inline"],
              ] as const
            ).map(([stroke, opacity, theme]) => (
              <path
                key={theme}
                className={theme}
                d={view.sittings
                  .slice(toCome)
                  .map((_, i) => `M${x} ${y + (toCome + i + 1) * band}h${w}`)
                  .join("")}
                stroke={stroke}
                strokeOpacity={opacity}
                strokeWidth="1.6"
                strokeDasharray="5 6"
              />
            ))}
            {/* clay weights hold the threads taut */}
            {Array.from({ length: 8 }, (_, i) => x + 12 + i * 24).map((cx) => (
              <g key={cx}>
                <path
                  d={`M${cx} 312L${cx - 8} 340Q${cx} 350 ${cx + 8} 340Z`}
                  fill={LOOM.clay}
                  stroke={LOOM.clayEdge}
                  strokeWidth="1.2"
                />
                <circle cx={cx} cy="325" r="2" fill={LOOM.clayHole} />
              </g>
            ))}
          </g>
        )}

        {woven.length > 0 && (
          <g clipPath={open >= 0 ? `url(#${id}-woven)` : undefined}>
            <rect
              x={x}
              y={y}
              width={w}
              height={foot - y}
              fill={dye.wool}
              style={{ filter: LOOM.clothShadow }}
            />
            {woven.map((s, i) => {
              const top = y + i * band;
              const dyed = i % 2 === 0;
              return (
                <g key={s.id} data-band={s.sign}>
                  <rect
                    x={x}
                    y={top}
                    width={w}
                    height={band}
                    fill={dyed ? dye.wool : dye.plain}
                  />
                  <path
                    d={signPath(s.sign, top, band)}
                    fill={dyed ? (gold ? LOOM.gold : dye.plain) : dye.wool}
                    style={ease("fill")}
                  />
                  <path
                    d={`M${x} ${top + 4}h${w}M${x} ${top + band - 4}h${w}`}
                    stroke={gold ? LOOM.gold : dye.edge}
                    style={ease("stroke")}
                    strokeWidth="3"
                    strokeDasharray={dyed ? undefined : "8 4"}
                  />
                </g>
              );
            })}
            <rect
              x={x}
              y={y}
              width={w}
              height={foot - y}
              fill={`url(#${id}-stitch)`}
            />
          </g>
        )}

        {(play || offLoom) && (
          <path
            style={fade(offLoom)}
            d={Array.from(
              { length: 17 },
              (_, i) => `M${x + i * 12} ${y + h}l${i % 2 ? -3 : 3} 26`,
            ).join("")}
            stroke={gold ? LOOM.gold : dye.plain}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        )}
        {(diamond || (play && standing?.diamond)) && (
          <g style={fade(diamond)}>
            <Diamond r={17} fill={dye.wool} stroke={LOOM.gold} />
            <Diamond r={10} fill={LOOM.gold} stroke={LOOM.goldEdge} />
          </g>
        )}

        {/* the beam, which becomes the rod the finished cloth hangs from */}
        <g style={{ filter: LOOM.beamShadow }}>
          <rect
            x={BEAM.x}
            y={BEAM.y}
            width={BEAM.w}
            height={BEAM.h}
            rx="7"
            fill={`url(#${id}-wood)`}
          />
          <Grain plank={BEAM} />
          {/* the beam's sawn ends, which the rod's gold caps cover */}
          {!gold &&
            [17, 283].map((cx) => (
              <g key={cx} fill="none" stroke={LOOM.grainDark}>
                <ellipse cx={cx} cy="41" rx="4.5" ry="14" fill={LOOM.end} />
                <ellipse
                  cx={cx}
                  cy="42"
                  rx="2.9"
                  ry="9"
                  strokeOpacity=".5"
                  strokeWidth=".7"
                />
                <ellipse
                  cx={cx}
                  cy="43"
                  rx="1.3"
                  ry="4"
                  strokeOpacity=".5"
                  strokeWidth=".7"
                />
              </g>
            ))}
          {(play || gold) && (
            <g style={fade(gold)}>
              <circle cx="14" cy="41" r="10" fill={LOOM.gold} />
              <circle cx="286" cy="41" r="10" fill={LOOM.gold} />
            </g>
          )}
        </g>
        <text
          x="150"
          y="48"
          textAnchor="middle"
          className="font-display"
          fontSize="20"
          letterSpacing="1.5"
          fill={gold ? LOOM.gold : LOOM.name}
          style={ease("fill")}
        >
          {view.name}
        </text>
      </svg>
      {offLoom && (!play || play.gold) && (
        // over the cloth alone, at its place in the drawing
        <span
          className="absolute overflow-hidden"
          style={{
            left: `${(100 * x) / VIEW.w}%`,
            top: `${(100 * (y - VIEW.y)) / VIEW.h}%`,
            width: `${(100 * w) / VIEW.w}%`,
            height: `${(100 * h) / VIEW.h}%`,
          }}
        >
          <FoilSheen />
        </span>
      )}
    </div>
  );
}

/** The dive's award beside its sittings: the kicker, the weaving, one caption. */
export function DiveWeavingPanel({
  view,
  sections,
  onceFinished = false,
  className,
}: {
  view: WeavingView;
  /** Shown only once every sitting is finished: the foot of a sitting before
   * the last, for a reader who finishes on it. */
  onceFinished?: boolean;
  /** The dive's sections, to link the ones with a miss once every sitting is woven. */
  sections?: DiveSectionRef[];
  className?: string;
}) {
  const progress = useProgress();
  const standing = useWeavingStanding(view);
  const spot = useRef<HTMLDivElement>(null);
  const { play, lifted, last, away, origin, set } = useWeavingMoment(
    view,
    standing,
    spot,
  );
  const missed =
    progress && standing?.offLoom && !standing.diamond
      ? (sections ?? [])
          .map((s) => ({
            ...s,
            right: quizScore(progress, view.quiz, s.questions).correct,
          }))
          .filter((s) => s.right < s.questions.length)
      : [];
  const questions = view.sittings.reduce((n, s) => n + s.questions.length, 0);
  if (onceFinished && !standing?.offLoom) return null;
  return (
    <aside
      aria-labelledby="dive-finish"
      className={cn("mx-auto w-full max-w-70 text-center", className)}
    >
      <p id="dive-finish" className="type-kicker text-ink">
        {standing?.diamond ? "Award earned" : "The award for going deeper"}
      </p>
      <div ref={spot} className="mt-3" style={away}>
        <DiveWeaving view={view} standing={standing} play={play} />
      </div>
      {lifted && standing && (
        <WeavingCelebration
          view={view}
          standing={standing}
          last={last}
          origin={origin}
          onUp={() => set("up")}
          onLeave={() => set("landing")}
          onClose={() => set("down")}
        />
      )}
      <p className="mt-3 min-h-10 font-ui text-sm text-ink-muted">
        {!standing
          ? null
          : standing.diamond
            ? "Every question right. It is on your Journey page with your other awards."
            : standing.offLoom
              ? `Every sitting woven, and off the loom. Get all ${questions} questions right for its gold diamond and the ${view.award} award. The latest answer counts.`
              : `${standing.done} of ${standing.total} sittings woven. It comes off the loom when the last is done.`}
      </p>
      {missed.length > 0 && (
        <ul className="mt-2 space-y-1 font-ui text-sm">
          {missed.map((s) => (
            <li key={s.id}>
              <a href={s.href ?? `#${s.id}`} className="link-underline">
                {s.title}
              </a>
              <span className="text-ink-muted">
                {" "}
                · {s.right} of {s.questions.length} right
              </span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

/** The line under the dive's title: how the weaving is made, and how far. */
export function WeavingLine({ view }: { view: WeavingView }) {
  const standing = useWeavingStanding(view);
  const questions = view.sittings.reduce((n, s) => n + s.questions.length, 0);
  if (!standing) return <p className="mt-4 h-5" aria-hidden />;
  return (
    <p className="mt-4 font-ui text-sm text-ink-muted">
      {standing.diamond ? (
        <>
          Every question right. You earned{" "}
          <span className="font-semibold text-ink">{view.award}</span>.
        </>
      ) : (
        <>
          Each sitting you finish weaves one band of its cloth,{" "}
          <span className="font-semibold text-ink">
            {standing.done} of {standing.total}
          </span>{" "}
          so far. Get all {questions} questions right for its gold diamond.
        </>
      )}
    </p>
  );
}

/** "· Finished" in a sitting's caption line, once every question has an answer. */
export function SittingFinished({
  view,
  sitting,
}: {
  view: WeavingView;
  sitting: string;
}) {
  const standing = useWeavingStanding(view);
  const i = view.sittings.findIndex((s) => s.id === sitting);
  if (!standing?.finished[i]) return null;
  return (
    <>
      {" · "}
      <span className="font-semibold text-ink">Finished</span>
    </>
  );
}
