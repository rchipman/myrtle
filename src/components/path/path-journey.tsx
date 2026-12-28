"use client";
/**
 * The Path's front door. A white road winds across an antique chart; the
 * chosen stop sits in the middle as a large medallion with its cards counted
 * underneath, and the stop's people, places, objects and ideas fan out from
 * behind it, sized by how much the stop is about them. Moving between stops
 * is a camera move: the old medallion shrinks back to a token, the view
 * zooms out (further for a longer trip), pans along the road and zooms back
 * in, and only once it arrives does the new stop grow into the medallion. Opening a stop takes 80% of the one before; collecting
 * every card masters it (shown by the checked dot, not the ring; Rob,
 * 2026-12-13).
 *
 * It fills the screen under the focus bar, like a game board. The chart is a
 * panorama that slides a step along behind the road at each stop (parallax), and the cloud
 * floats and leans gently toward the cursor, the nearer items more.
 *
 * Side stops (optional detours) branch off the road after a stop: a short
 * dotted spur with a small diamond for each marks the place on the road, and
 * the stop's caption offers "Step off the road" to each. They are never
 * stops: not counted, never locked, never needed to open the next stop.
 *
 * The rules live in lib/progress/stops.ts; the stops come from the server
 * (lib/content/path-stops.ts). Under reduced motion everything still moves
 * between states, just without travel, float or parallax.
 */
import { createPortal } from "react-dom";
import { modalOpen } from "@/lib/modal-open";
import Image from "@/components/myrtle/media-image";
import { ArtSwap } from "@/components/myrtle/art-swap";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import Link from "@/components/myrtle/link";
import {
  ArrowRight,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Lock,
  MapPin,
  Play,
  UserRound,
} from "lucide-react";
import type {
  CloudItem,
  CloudKind,
  PathStop,
  SideStopCard,
} from "@/lib/content/path-stops";
// Next's own router, not nav-skeleton's: on the move to the next stop the
// board stays, settled on it, until that stop's page is ready, never a
// loading skeleton between (path-step-transition-settle).
import { useRouter } from "next/navigation";
import {
  useJourney,
  useProgress,
  type JourneyData,
} from "@/lib/progress/hooks";
import {
  markDeckUp,
  markListen,
  peekTravel,
  reducedMotion,
  takeTravel,
  type Travel,
} from "@/lib/path-travel";
import { latestAnswers, readerMode, sessionSide } from "@/lib/progress/rules";
import { stopStates, walkedTo, type StopState } from "@/lib/progress/stops";
import { cn } from "@/lib/cn";
import { Tip } from "@/components/myrtle/tip";
import { StepStamp } from "./step-stamp";
import { usePathProgress } from "./path-context";
import { useBoardSound } from "./board-sound";
import { audioContext, useLook, useSound } from "@/lib/sound/controller";
import { PAPER } from "@/components/passport/stamp";
import { useSceneLook } from "@/lib/scene-look";
import { buttonClass } from "@/components/myrtle/button";
import { PlayButton } from "@/components/myrtle/play-ring";
import { openVoice } from "./narrator-voice";

const KIND_ICON: Record<CloudKind, typeof MapPin> = {
  person: UserRound,
  place: MapPin,
  object: Box,
  theme: Lightbulb,
};
const KIND_LABEL: Record<CloudKind, string> = {
  person: "Person",
  place: "Place",
  object: "Object",
  theme: "Idea",
};

/** Travel time for one stop; longer trips take a little longer. */
const TRAVEL_MS = 1100;

/** A trip of `steps` stops: how long it takes and how far the view pulls back. */
/** The ease in on the stop just finished, as the board shows on a move. */
const SETTLE_MS = 800;

/** The stretch of dotted line a move draws in: from one stop to the next. */
type Drawing = { from: number; to: number; on: boolean };
function drawingFor(
  stops: { id: string }[],
  m: Travel,
  on: boolean,
): Drawing | null {
  const from = stops.findIndex((s) => s.id === m.from);
  const to = stops.findIndex((s) => s.id === m.to);
  return from >= 0 && to > from ? { from, to, on } : null;
}

function trip(steps: number) {
  const extra = Math.min(4, Math.max(0, steps - 1));
  return {
    ms: TRAVEL_MS + extra * 200,
    out: Math.min(0.42, 0.16 + extra * 0.065),
  };
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

/**
 * The stage's size, measured before the first paint, so the road, the
 * medallion and the camera are drawn where they belong at once and never
 * slide from a guess (path-step-transition-settle). The guess is only for
 * the server's HTML.
 */
function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 960, h: 560 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setSize({ w: r.width, h: r.height });
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/**
 * The cursor's place over the stage, -1 to 1 each way, written to CSS
 * variables (--px, --py) on the stage once a frame, so following the cursor
 * never re-renders anything. Off under reduced motion and for touch.
 */
function usePointerLean(reduced: boolean) {
  const frame = useRef(0);
  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (reduced || e.pointerType !== "mouse") return;
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 2 - 1;
      const py = ((e.clientY - r.top) / r.height) * 2 - 1;
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        el.style.setProperty("--px", px.toFixed(3));
        el.style.setProperty("--py", py.toFixed(3));
      });
    },
    [reduced],
  );
  const onPointerLeave = useCallback((e: PointerEvent<HTMLElement>) => {
    cancelAnimationFrame(frame.current);
    e.currentTarget.style.setProperty("--px", "0");
    e.currentTarget.style.setProperty("--py", "0");
  }, []);
  return { onPointerMove, onPointerLeave };
}

export function PathJourney({
  stops,
  chart,
  journey,
  narrated = false,
}: {
  /** Every stop is read aloud: the chosen stop's card offers Play. */
  narrated?: boolean;
  /** For the journey line shown while the move to the next stop runs. */
  journey: JourneyData;
  stops: PathStop[];
  /** The antique chart, rendered on the server, laid behind the road. */
  chart: ReactNode;
}) {
  const progress = useProgress();
  const walked = usePathProgress();
  const reduced = useReducedMotion();
  const router = useRouter();
  // for the road's mask; useId's punctuation would need escaping in url(#…)
  const pathId = `road${useId().replace(/[^\w-]/g, "")}`;
  const j = useJourney(journey);
  // Arriving from a stop's Reflect button: this board carries the reader to
  // the next stop (path-step-transition). Read once, on the first render.
  // (A board kept alive by the router reads again each time it is shown.)
  const pending = useRef<Travel | null>(null);
  // (Not under reduced motion: that is a plain cut, with no letterbox shown
  // while the next stop loads.)
  const [move, setMove] = useState<Travel | null>(() =>
    typeof window === "undefined" || reducedMotion() ? null : peekTravel(),
  );
  const [stageRef, { w: width, h: height }] = useSize();
  const narrow = width < 640;
  const { onPointerMove, onPointerLeave } = usePointerLean(reduced);

  const {
    stops: states,
    current,
    sideDone,
  } = useMemo(() => {
    const own = progress && sessionSide(progress);
    const latest = latestAnswers(own?.answers ?? []);
    const read = new Set((own?.reads ?? []).map((r) => r.idea));
    // Side stops stay out of the road's rules: only whether each is done,
    // by the passport's own rule when the path's progress is here.
    const sideDone = new Set(
      walked
        ? walked.sideStops.filter((x) => x.complete).map((x) => x.id)
        : stops
            .flatMap((s) => s.side ?? [])
            .filter((x) => sideStopDone(x, latest, read))
            .map((x) => x.id),
    );
    // A stop opens, and shows mastered, by the stamp: its step finished.
    const stamped = walked
      ? new Set(walked.sessions.filter((x) => x.complete).map((x) => x.id))
      : undefined;
    return {
      ...stopStates(
        stops,
        latest,
        read,
        stamped,
        progress ? readerMode(progress) : undefined,
      ),
      sideDone,
    };
  }, [progress, stops, walked]);

  // null follows the reader's current stop until they choose one.
  const [chosen, setChosen] = useState<number | null>(() => {
    const at = move ? stops.findIndex((s) => s.id === move.from) : -1;
    return at >= 0 ? at : null;
  });
  const sel = chosen ?? current;
  // Arriving on a move, the stop just finished is already drawn as the
  // medallion, its cloud out: nothing grows or shifts once the board shows
  // (path-step-transition-settle).
  const [fanned, setFanned] = useState<number | null>(() =>
    move ? chosen : null,
  );
  // The dotted line on a move: it stops at the stop just finished, then
  // draws in to the next one as the camera travels.
  const [drawing, setDrawing] = useState<Drawing | null>(() =>
    move ? drawingFor(stops, move, false) : null,
  );
  const [travelMs, setTravelMs] = useState(TRAVEL_MS);
  const timer = useRef<number | undefined>(undefined);
  // The two bars over the page while the move runs, and how far the top one
  // comes down over the map: the cloud keeps clear of it.
  const board = useRef<HTMLElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const [bars, setBars] = useState<Bars | null>(null);
  const zoom = useRef<HTMLDivElement>(null);
  const chartZoom = useRef<HTMLDivElement>(null);

  // First paint: let the cloud fan out once the page has settled.
  useEffect(() => {
    timer.current = window.setTimeout(() => setFanned(-1), 250);
    return () => window.clearTimeout(timer.current);
  }, []);

  // the chosen stop's music and scene, from the first move on
  // (path-board-sound)
  // the corner widget names it, pauses it and holds the levels: the board
  // has no sound button of its own (global-sound-widget, mock B)
  const sound = useBoardSound(stops[sel]?.sound, false, `Stop ${sel + 1}`);
  const hasSound = stops.some((s) => s.sound?.music || s.sound?.scene);
  useLook(hasSound ? { weather: true, scenes: true } : undefined);

  const go = (i: number, at = sel) => {
    const next = Math.max(0, Math.min(stops.length - 1, i));
    if (next === at) return;
    sound.start(true);
    const { ms, out } = trip(Math.abs(next - at));
    setChosen(next);
    setFanned(null);
    setTravelMs(ms);
    if (!reduced) {
      // Pull back, travel, close in again: the pan runs underneath.
      const easing = "cubic-bezier(.45,0,.55,1)";
      zoom.current?.animate(
        [{ scale: 1 }, { scale: 1 - out, offset: 0.5 }, { scale: 1 }],
        { duration: ms, easing },
      );
      chartZoom.current?.animate(
        [{ scale: 1 }, { scale: 1 - out * 0.3, offset: 0.5 }, { scale: 1 }],
        { duration: ms, easing },
      );
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => setFanned(next),
      reduced ? 0 : ms - 120,
    );
  };
  // The move (path-step-transition-settle): the board shows letterboxed and
  // settled on the stop just finished, the camera eases in on it, then
  // travels to the next stop while the dotted line draws in between, and
  // the next stop's deck slides up. A tap or key skips ahead. Before the
  // first paint, so the board never shows a frame of anything else.
  useLayoutEffect(() => {
    // (kept until finished: a development double-run must not lose it)
    const m = takeTravel() ?? pending.current;
    if (!m) return;
    pending.current = m;
    const from = stops.findIndex((s) => s.id === m.from);
    const to = stops.findIndex((s) => s.id === m.to);
    const finish = () => {
      pending.current = null;
      markDeckUp(m.to);
      router.push(`/path/${m.to}`);
    };
    // No board between: reduced motion (a plain cut, the decks still too), a
    // stop this board doesn't know, or a window too short for the stop to
    // show whole between the bars (a phone on its side).
    const short = (stageRef.current?.clientHeight ?? 0) < MOVE_MIN;
    if (reducedMotion() || short || from < 0 || to < 0) {
      setMove(null);
      setDrawing(null);
      return finish();
    }

    setMove(m);
    setChosen(from);
    setFanned(from);
    setDrawing(drawingFor(stops, m, false));
    // the next stop's page is fetched while the board travels
    router.prefetch(`/path/${m.to}`);
    // settle: a slight ease in on the stop, already drawn
    zoom.current?.animate([{ scale: 0.94 }, { scale: 1 }], {
      duration: SETTLE_MS,
      easing: "cubic-bezier(.2,.8,.3,1)",
    });
    const t1 = window.setTimeout(() => {
      go(to, from);
      setDrawing(drawingFor(stops, m, true));
    }, 900);
    const t2 = window.setTimeout(
      finish,
      900 + trip(Math.abs(to - from)).ms + 900,
    );
    const skip = () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      finish();
    };
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
      setMove(null);
      setDrawing(null);
    };
    // runs when the board is shown; the request is read once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Where the bars sit: measured before the first paint, and again if the
  // page resizes.
  useLayoutEffect(() => {
    const b = board.current;
    const c = controls.current;
    if (!move || !b || !c) return;
    const place = () => {
      const at = b.getBoundingClientRect();
      if (!at.height) return;
      const over = Math.round(at.height * BAR);
      setBars({
        top: Math.round(at.top) + over,
        foot: Math.floor(c.getBoundingClientRect().top),
        over,
      });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(b);
    // its padding too, which the content box leaves out
    ro.observe(c, { box: "border-box" });
    return () => ro.disconnect();
  }, [move]);

  // Play on the stop's card: open the narrator's voice and the beds inside
  // this tap (an iPhone's rule), then open the stop as the move does, deck sliding up,
  // and the stop's narrator starts as it lands.
  const listen = (id: string) => {
    openVoice();
    // and the beds' context, which the stop's music and scene play through
    audioContext();
    markListen(id);
    markDeckUp(id);
    router.push(`/path/${id}`);
  };

  // The camera has arrived: the stop grows into the medallion, the cloud fans.
  const isFanned = fanned === -1 || fanned === sel;
  // The caption keeps the last stop arrived at while it sinks away.
  const [capAt, setCapAt] = useState(sel);
  if (isFanned && capAt !== sel) setCapAt(sel);
  const shown = stops[capAt] ?? stops[sel];
  // The side stop strip stays mounted, keeping the last side stops while it
  // is out of sight, so it slides in as well as out.
  const [sideKept, setSideKept] = useState(shown.side);
  if (shown.side && shown.side !== sideKept) setSideKept(shown.side);
  // A side stop opens once the stop it branches from is stamped (Rob,
  // 2026-12-13: "agreed"), never required to walk on.
  const sideFrom = shown.side ? shown : undefined;
  const [sideFromKept, setSideFromKept] = useState(sideFrom);
  if (sideFrom && sideFrom !== sideFromKept) setSideFromKept(sideFrom);
  const sideOpen = sideFromKept
    ? !!states[stops.indexOf(sideFromKept)]?.mastered
    : false;

  // Geometry, in stage pixels.
  const H = Math.max(400, height);
  const M = narrow ? 132 : Math.round(Math.min(220, Math.max(160, H * 0.32)));
  // The medallion a little above the middle, leaving room for the caption
  // and below the side stop strip at the top, on a path that has any.
  const hasSide = stops.some((s) => s.side?.length);
  const cy = Math.round(
    Math.max(
      Math.min(H * 0.44, H - M / 2 - 128),
      hasSide ? SIDE_STRIP + M / 2 + 12 : 0,
    ),
  );
  const capTop = cy + M / 2 + 18;
  const S = Math.max(260, Math.min(620, width * 0.6));
  const A = Math.round(Math.min(narrow ? 70 : 110, H * 0.17));
  const x = (i: number) => (i + 1) * S;
  // the walked line runs to the last stop reached in order, even where an
  // Explorer finds every stop open
  const lastOpen = walkedTo(states);
  const road = useMemo(() => {
    const seg = (i: number) => {
      const up = i % 2 === 0 ? -1 : 1;
      return `C${x(i) + S * 0.45} ${cy + A * up} ${x(i + 1) - S * 0.45} ${cy + A * up} ${x(i + 1)} ${cy}`;
    };
    const run = (from: number, to: number) => {
      let d = `M${x(from)} ${cy}`;
      for (let i = from; i < to; i++) d += seg(i);
      return d;
    };
    // The road begins at the first stop and ends at the last: no road runs on
    // past either end.
    // On a move the walked line stops at the stop just finished; the stretch
    // to the next stop is drawn in on its own as the camera travels.
    const walkedTo = drawing ? Math.min(lastOpen, drawing.from) : lastOpen;
    return {
      all: run(0, Math.max(0, stops.length - 1)),
      walked: run(0, walkedTo),
      drawn: drawing ? run(drawing.from, drawing.to) : null,
      // the dots for it run from the first stop, so they fall in step with
      // the walked line's
      drawnDots: drawing ? run(0, drawing.to) : null,
    };
    // x depends on S only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [S, cy, A, stops.length, lastOpen, drawing?.from, drawing?.to]);

  const stop = stops[sel];
  const state = states[sel];
  if (!stop || !state) return null;
  const camera = width / 2 - x(sel);
  // The chart is a panorama, wider than the screen by a pan step per stop:
  // each stop slides it one step along, far slower than the road (parallax).
  const panStep = Math.round(Math.min(56, Math.max(24, width * 0.04)));
  const pan = panStep * Math.max(0, stops.length - 1);
  const drift = -panStep * sel;
  // Settling on the stop just finished, before the travel: the board holds
  // still, and a late resize (a phone's page settling) moves it at once.
  const still = !!drawing && !drawing.on;
  const travel =
    reduced || still
      ? "none"
      : `transform ${travelMs}ms cubic-bezier(.65,0,.35,1)`;

  const onKey = (e: KeyboardEvent) => {
    // Keys meant for something open over the map (the passport turning its
    // pages) leave the road where it is, including ones bubbling up through
    // a portal from outside the map.
    if (
      e.defaultPrevented ||
      !e.currentTarget.contains(e.target as Node) ||
      modalOpen() ||
      // the sound levels' sliders take the arrows themselves
      (e.target as Element).closest?.("[popover]")
    )
      return;
    if (e.key === "ArrowRight") go(sel + 1);
    else if (e.key === "ArrowLeft") go(sel - 1);
    else return;
    e.preventDefault();
  };

  const cloud = narrow ? stop.cloud.slice(0, 7) : stop.cloud;

  return (
    <section
      ref={board}
      aria-label="The path, stop by stop"
      aria-roledescription="carousel"
      inert={move ? true : undefined}
      onKeyDown={onKey}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative -mx-6 flex min-h-0 flex-1 flex-col overflow-clip bg-surface-sunken md:-mx-12"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-[70px] -bottom-[70px] -left-[70px] opacity-60"
        style={{
          width: `calc(100% + 140px + ${pan}px)`,
          translate: `calc(${drift}px + var(--px, 0) * -14px) calc(var(--py, 0) * -10px)`,
          transition:
            reduced || still
              ? "none"
              : `translate ${travelMs + 400}ms cubic-bezier(.33,1,.68,1)`,
        }}
      >
        <div ref={chartZoom} className="size-full">
          {chart}
        </div>
      </div>

      <div ref={stageRef} className="relative min-h-0 flex-1">
        <StopScene stops={stops} sel={sel} settleMs={travelMs} still={still} />
        {/* The road and every stop on it, panned so the chosen stop is centred,
            inside the camera's zoom (about the medallion's spot). */}
        <div
          ref={zoom}
          className="absolute inset-0"
          style={{ transformOrigin: `${width / 2}px ${cy}px` }}
        >
          <div
            className="absolute inset-y-0 left-0"
            style={{
              width: x(stops.length + 1),
              transform: `translateX(${camera}px)`,
              transition: travel,
            }}
          >
            <svg
              aria-hidden
              className="absolute inset-0 overflow-visible"
              width={x(stops.length + 1)}
              height={H}
              fill="none"
              strokeLinecap="round"
            >
              <path d={road.all} stroke="var(--rule-strong)" strokeWidth={20} />
              <path
                d={road.all}
                stroke="var(--surface-raised)"
                strokeWidth={16}
              />
              <path
                d={road.walked}
                stroke="var(--ink-muted)"
                strokeWidth={2}
                strokeDasharray="2 9"
              />
              {road.drawn && drawing && (
                <>
                  {/* The dots stay still; a solid stroke under a mask
                      uncovers them from this stop to the next. */}
                  <mask
                    id={`${pathId}-draw`}
                    maskUnits="userSpaceOnUse"
                    style={{ maskType: "alpha" }}
                  >
                    <path
                      d={road.drawn}
                      stroke="currentColor"
                      strokeWidth={8}
                      pathLength={1}
                      strokeDasharray="1 1"
                      style={{
                        strokeDashoffset: drawing.on ? 0 : 1,
                        transition: drawing.on
                          ? `stroke-dashoffset ${travelMs}ms cubic-bezier(.65,0,.35,1)`
                          : "none",
                      }}
                    />
                  </mask>
                  <path
                    d={road.drawnDots ?? road.drawn}
                    stroke="var(--ink-muted)"
                    strokeWidth={2}
                    strokeDasharray="2 9"
                    mask={`url(#${pathId}-draw)`}
                  />
                </>
              )}
              {stops.map(
                (s, i) =>
                  s.side && (
                    <SideSpur
                      key={s.id}
                      side={s.side}
                      done={sideDone}
                      // the middle of the road to the next stop, where it
                      // bends furthest (or a little past the last stop)
                      at={
                        i < stops.length - 1
                          ? [
                              x(i) + S / 2,
                              cy + 0.75 * A * (i % 2 === 0 ? -1 : 1),
                            ]
                          : [x(i) + S * 0.4, cy]
                      }
                      reach={Math.max(34, A * 0.5)}
                    />
                  ),
              )}
            </svg>
            {stops.map((s, i) => (
              <StopToken
                key={s.id}
                stop={s}
                state={states[i]}
                selected={i === sel}
                grown={i === sel && isFanned}
                size={M}
                small={narrow ? 44 : 56}
                left={x(i)}
                top={cy}
                reduced={reduced}
                onSelect={() => go(i)}
              />
            ))}
          </div>
        </div>

        {/* The cloud: fans out from behind the chosen medallion. */}
        <ul
          aria-label={`Who and what “${stop.title}” is about`}
          className="pointer-events-none absolute inset-0"
        >
          {cloud.map((item, k) => (
            <CloudToken
              key={`${stop.id}-${item.key}`}
              item={item}
              index={k}
              count={cloud.length}
              shown={isFanned}
              center={[width / 2, cy]}
              medallion={M}
              bounds={[width, H]}
              top={
                move
                  ? // clear of the bar, and of its own float and lean
                    (bars?.over ?? 0) + 16
                  : stop.side?.length
                    ? SIDE_STRIP
                    : 0
              }
              narrow={narrow}
              reduced={reduced}
              still={still}
            />
          ))}
        </ul>

        {/* What sits under the medallion: where, what, and its stamp. */}
        <div
          className="absolute inset-x-0 px-4 text-center"
          style={{
            top: capTop,
            // Off the road it sinks below the map, and rises again with the
            // next stop's words once the road has settled (Rob, 2026-12-13:
            // "that card can also slide out and in ... but faster").
            translate: isFanned ? "0 0" : `0 ${H - capTop + 24}px`,
            transition: reduced
              ? "none"
              : isFanned
                ? "translate 380ms cubic-bezier(.2,.8,.3,1)"
                : "translate 220ms cubic-bezier(.55,0,.85,.35)",
          }}
          aria-live="polite"
          // off the road it keeps the last stop's words: never its Play
          inert={!isFanned}
        >
          {/* On paper, so it reads over the painted scene. The paper is
              light in both themes, so its words take the parchment colours
              (in the ink theme they were near-white on paper). */}
          <div
            data-theme="parchment"
            className="mx-auto w-fit rounded-md border border-rule bg-(--paper) px-5 pt-2.5 pb-2 shadow-raised"
            style={{ "--paper": PAPER } as React.CSSProperties}
          >
            <p className="type-kicker text-ink">
              Stop {shown.n} of {stops.length} · {shown.eraLabel}
              {shown.linkLabel && ` · ${shown.linkLabel}`}
            </p>
            <h2 className="mt-1 font-read text-2xl leading-tight font-medium text-ink sm:text-3xl">
              {shown.title}
            </h2>
            <div className="mx-auto mt-2 flex w-fit items-center gap-3 border-t border-rule pt-2">
              <StepStamp
                step={shown.id}
                size={56}
                count={false}
                className="text-left"
              />
              {/* Play beside the stamp (Rob, 2026-12-21: "Yes beside the
                  stamp"): the stop opens with its deck sliding up and the
                  narrator starts as it lands, without a second tap. The
                  stop player's ring, unfilled, so Walk the path stays the
                  one filled button (mock A). */}
              {narrated && states[stops.indexOf(shown)]?.open && (
                <span
                  data-listen
                  className="relative grid size-11 shrink-0 place-items-center"
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 40 40"
                    className="pointer-events-none absolute inset-0"
                  >
                    <circle
                      cx="20"
                      cy="20"
                      r="18.5"
                      fill="none"
                      strokeWidth="2"
                      className="stroke-rule"
                    />
                  </svg>
                  <PlayButton
                    label={`Listen to ${shown.title}`}
                    onClick={() => listen(shown.id)}
                    className="size-11 text-ink"
                  >
                    <Play className="size-4" />
                  </PlayButton>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Side stops: a strip that slides down from the top of the map once
            the road settles, above the stop (Rob, 2026-12-13: "slide down
            from the top above the step"); the cloud keeps clear of it. */}
        {sideKept && (
          <div
            className="absolute inset-x-0 top-0 px-4 pt-3"
            // under the top bar on a move: kept off, never cut by its edge
            inert={!(isFanned && shown.side) || !!move}
            style={{
              translate: isFanned && shown.side && !move ? "0 0" : "0 -110%",
              transition: reduced
                ? "none"
                : isFanned
                  ? "translate 380ms cubic-bezier(.2,.8,.3,1)"
                  : "translate 220ms cubic-bezier(.55,0,.85,.35)",
            }}
          >
            <SideLinks
              side={sideKept}
              done={sideDone}
              open={sideOpen}
              from={sideFromKept?.title ?? ""}
            />
          </div>
        )}
      </div>

      <Controls
        ref={controls}
        stops={stops}
        states={states}
        sel={sel}
        go={go}
        narrow={narrow}
        // the sound button comes on as the camera leaves: its room is kept
        // from the start, so nothing shifts mid-move
        roomForSound={!!move}
      />
      {move && <Letterbox line={journeyLine(j)} bars={bars} />}
    </section>
  );
}

/** How much of the board the top bar covers. */
const BAR = 0.11;

/** Where the bars' inner edges sit in the window, in pixels, and how far the
 * top one comes down over the board. */
type Bars = { top: number; foot: number; over: number };

/**
 * Bars over the top and foot of the window while the move runs; the journey
 * line rides in the foot. They are in place from the board's first frame,
 * never closing in over a board already shown (path-step-transition-settle:
 * Rob saw it letterbox a second time). They cover the page's own bars whole
 * (Rob, 2026-12-27: "i agree with covering both completely"): the top one the
 * header and passport line, down to a little way into the map; the foot one
 * everything from the row of stop numbers down, the sound button with it.
 * Dark in both themes, as the Atlas's watch mode bars are (the ink theme's own
 * ink is near-white). Drawn on the body, since the board clips what leaves it. They take the
 * tap that skips the move, so it never lands on a control hidden beneath.
 */
function Letterbox({ line, bars }: { line: string | null; bars: Bars | null }) {
  if (!bars) return null;
  const bar = "fixed inset-x-0 z-[80] bg-ink";
  return createPortal(
    <>
      <div
        data-letterbox="top"
        data-theme="parchment"
        aria-hidden
        className={cn(bar, "top-0")}
        style={{ height: bars.top }}
      />
      <div
        data-letterbox="foot"
        data-theme="parchment"
        className={cn(bar, "bottom-0 flex items-center justify-center px-4")}
        style={{ top: bars.foot }}
      >
        {line && (
          <p className="type-ui-caption text-on-ink/80" role="status">
            {line}
          </p>
        )}
      </div>
    </>,
    document.body,
  );
}

function journeyLine(j: ReturnType<typeof useJourney>) {
  if (!j?.station) return null;
  return j.station.next
    ? `${j.station.current.place}, ${j.station.along}% of the way to ${j.station.next.place}`
    : j.station.current.place;
}

function StopToken({
  stop,
  state,
  selected,
  grown,
  size,
  small,
  left,
  top,
  reduced,
  onSelect,
}: {
  stop: PathStop;
  state: StopState;
  selected: boolean;
  /** Grown into the medallion: the camera has arrived here. */
  grown: boolean;
  size: number;
  small: number;
  left: number;
  top: number;
  reduced: boolean;
  onSelect: () => void;
}) {
  const scale = grown ? 1 : small / size;
  const label = `Stop ${stop.n}: ${stop.title}${
    state.mastered ? ", mastered" : state.open ? "" : ", not open yet"
  }`;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={label}
      aria-current={selected ? "step" : undefined}
      tabIndex={selected ? -1 : 0}
      className={cn(
        "group absolute rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink",
        selected ? "z-10 cursor-default" : "z-0",
      )}
      style={{
        left,
        top,
        width: size,
        height: size,
        transform: `translate(-50%, -50%) scale(${scale})`,
        transition: reduced
          ? "none"
          : "transform 700ms cubic-bezier(.65,0,.35,1)",
      }}
    >
      <span
        className={cn(
          "absolute inset-0 overflow-hidden rounded-full bg-surface-raised shadow-raised",
          // one cream ring as it grows and shrinks, stamped or not; the
          // coloured picture and the checked dot carry the status (Rob,
          // 2026-12-13: the ink ring was a bit much)
          "border-surface-raised",
        )}
        style={{
          borderWidth: grown ? 7 : 7 * (size / small) * 0.35,
          transition: reduced
            ? "none"
            : "border-width 700ms cubic-bezier(.65,0,.35,1)",
        }}
      >
        {stop.image.src && (
          <ArtSwap img={stop.image}>
            {(pic) => (
              // scaled by transform, so one file serves the token and the
              // grown medallion: the grown size
              <Image
                src={pic.src}
                alt=""
                fill
                sizes={`${size}px`}
                // the stop in the middle is there as the board shows, not
                // painted in after (path-step-transition-settle)
                loading={selected ? "eager" : undefined}
                fetchPriority={selected ? "high" : undefined}
                style={
                  pic.focus && {
                    objectPosition: `${pic.focus[0] * 100}% ${pic.focus[1] * 100}%`,
                  }
                }
                className={cn(
                  "size-full object-cover",
                  !state.open && "opacity-55 grayscale",
                )}
              />
            )}
          </ArtSwap>
        )}
      </span>
      <span
        aria-hidden
        className="transition-opacity duration-300"
        // The badge comes back once the medallion has shrunk to a token.
        style={{
          opacity: grown ? 0 : 1,
          transitionDelay: grown || reduced ? "0ms" : "550ms",
        }}
      >
        {/* the number is sized by its dot (56% of its height), so it keeps
            scale with the dot at any medallion size (Rob, 2026-12-22: "On
            the phone the numbers on the steps ... are not displayed to scale
            with the dot") */}
        <span
          aria-hidden
          className="absolute -top-[6%] -right-[6%] grid size-[46%] place-items-center rounded-full border-2 border-surface-raised bg-ink font-ui font-semibold text-on-ink tabular-nums [container-type:size]"
        >
          {state.mastered ? (
            <Check className="size-[60%]" strokeWidth={3} />
          ) : !state.open ? (
            <Lock className="size-[50%]" strokeWidth={2.5} />
          ) : (
            <span className="text-[56cqh] leading-none">{stop.n}</span>
          )}
        </span>
      </span>
    </button>
  );
}

/** The side stop strip's height at the top of the map, kept clear. */
const SIDE_STRIP = 76;

/** The least map height a move is shown in: past the foot of the medallion
 * (256) and of the cloud's lowest (274) on the shortest map drawn, H 400. */
const MOVE_MIN = 280;

/** Where cloud item k of n sits: around the medallion, clear of the caption below. */
function placement(
  k: number,
  n: number,
  size: number,
  center: [number, number],
  medallion: number,
  bounds: [number, number],
  narrow: boolean,
  top = 0,
) {
  // Angles run clockwise from lower left, over the top, to lower right,
  // leaving a wedge open below for the title.
  // (wider on a phone: the card under the medallion holds Play too)
  const gap = narrow ? 80 : 56;
  const from = 90 + gap;
  const span = 360 - gap * 2;
  const angle =
    ((from + (n === 1 ? span / 2 : (span * k) / (n - 1))) * Math.PI) / 180;
  const ring =
    medallion / 2 +
    size / 2 +
    (narrow ? 22 : 34) +
    (k % 2) * (narrow ? 26 : 46);
  const rx = ring * (narrow ? 1.05 : 1.55);
  let dx = Math.cos(angle) * rx;
  let dy = Math.sin(angle) * ring;
  const [w, h] = bounds;
  const m = 8;
  dx = Math.max(-w / 2 + size / 2 + m, Math.min(w / 2 - size / 2 - m, dx));
  dy = Math.max(
    -center[1] + top + size / 2 + m,
    Math.min(h - center[1] - size - 40, dy),
  );
  return [dx, dy] as const;
}

function CloudToken({
  item,
  index,
  count,
  shown,
  center,
  medallion,
  bounds,
  top,
  narrow,
  reduced,
  still = false,
}: {
  item: CloudItem;
  index: number;
  count: number;
  shown: boolean;
  center: [number, number];
  medallion: number;
  bounds: [number, number];
  /** Room kept free at the top of the map, for the side stop strip. */
  top: number;
  narrow: boolean;
  reduced: boolean;
  /** Arriving on a move: already in place; a late resize of the board
   * moves it at once, never sliding (path-step-transition-settle). */
  still?: boolean;
}) {
  const size = (narrow ? [0, 34, 42, 52] : [0, 44, 56, 70])[item.weight];
  const [dx, dy] = placement(
    index,
    count,
    size,
    center,
    medallion,
    bounds,
    narrow,
    top,
  );
  const Icon = KIND_ICON[item.kind];
  const depth = [0, 6, 10, 16][item.weight];
  return (
    <li
      className="absolute flex flex-col items-center"
      style={{
        left: center[0],
        top: center[1],
        width: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        opacity: shown ? 1 : 0,
        transform: shown
          ? `translate(${dx}px, ${dy}px) scale(1)`
          : "translate(0, 0) scale(0.3)",
        transition: still
          ? "none"
          : reduced
            ? "opacity 150ms"
            : `transform 600ms cubic-bezier(.2,.8,.25,1.1) ${shown ? 250 + index * 45 : 0}ms, opacity 300ms ${shown ? 250 + index * 45 : 0}ms`,
      }}
    >
      <span
        className="flex flex-col items-center"
        style={{
          // Nearer (bigger) items lean further toward the cursor.
          translate: `calc(var(--px, 0) * ${depth}px) calc(var(--py, 0) * ${depth * 0.7}px)`,
          transition: "translate 900ms cubic-bezier(.33,1,.68,1)",
        }}
      >
        <span
          className="path-float flex flex-col items-center"
          style={{
            animationDelay: `${-index * 0.9}s`,
            animationDuration: `${5 + (index % 3) * 0.8}s`,
          }}
        >
          <span
            className="grid place-items-center overflow-hidden rounded-full border-2 border-surface-raised bg-surface shadow-raised"
            style={{ width: size, height: size }}
          >
            {item.src ? (
              <Image
                src={item.src}
                alt=""
                width={size}
                height={size}
                // fanning out from the medallion: loaded with it
                loading="eager"
                className="size-full object-cover"
              />
            ) : (
              <Icon aria-hidden className="size-[42%] text-ink-muted" />
            )}
          </span>
          <span
            className={cn(
              "mt-1 rounded-sm bg-surface-raised/85 px-1.5 text-center font-ui leading-tight whitespace-nowrap text-ink",
              item.weight === 3 ? "text-sm font-semibold" : "text-xs",
            )}
          >
            <span className="sr-only">{KIND_LABEL[item.kind]}: </span>
            {item.name}
          </span>
        </span>
      </span>
    </li>
  );
}

/** A side stop is done once its ideas are read and every card is collected. */
function sideStopDone(
  x: SideStopCard,
  latest: Map<string, { correct: boolean }>,
  read: Set<string>,
) {
  return (
    x.ideas.every((id) => read.has(id)) &&
    x.cards.every((k) => latest.get(k)?.correct)
  );
}

/**
 * Where side stops leave the road: a short dotted spur up from the road, one
 * small diamond for each, filled once done. Drawn only: the caption under
 * the stop holds the links.
 */
function SideSpur({
  side,
  done,
  at: [mx, my],
  reach,
}: {
  side: SideStopCard[];
  done: Set<string>;
  at: [number, number];
  reach: number;
}) {
  const r = 7;
  return (
    <g>
      {side.map((x, k) => {
        const dx = (k - (side.length - 1) / 2) * 26;
        const ex = mx + dx;
        const ey = my - reach;
        const got = done.has(x.id);
        return (
          <g key={x.id}>
            <path
              d={`M${mx} ${my} Q${mx} ${my - reach * 0.6} ${ex} ${ey + r}`}
              stroke="var(--ink-muted)"
              strokeWidth={1.5}
              strokeDasharray="2 5"
            />
            <path
              d={`M${ex} ${ey - r} L${ex + r} ${ey} L${ex} ${ey + r} L${ex - r} ${ey} Z`}
              fill={got ? "var(--ink)" : "var(--surface-raised)"}
              stroke="var(--ink-muted)"
              strokeWidth={1.5}
            />
          </g>
        );
      })}
    </g>
  );
}

/** The weathers there are (globals.css, .atlas-scene-*). */
const WEATHERS = ["storm", "underwater", "waves", "crowd"] as const;

/**
 * The chosen stop's painted place, faint along the foot of the map, and its
 * weather over the map, as on Read and the Atlas's watch mode (Rob,
 * 2026-12-13: "a scene bottom and weather on the whole path stepper"). Moving
 * along the road, the scene sinks out below the map and the next one rises
 * in as the stop settles (globals.css, .path-scene; "slide out and in as the
 * step settles instead of a fade"). The waves menu's switches
 * turn either off, and the art switch off hides the painting
 * (lib/scene-look.ts, .read-scene). The paintings load as the reader nears
 * them: the chosen stop's and its neighbours'.
 */
function StopScene({
  stops,
  sel,
  settleMs,
  still = false,
}: {
  stops: PathStop[];
  sel: number;
  /** How long the road takes to bring the stop to the centre. */
  settleMs: number;
  /** Arriving on a move: this stop's scene is already there, not rising or
   * fading in (path-step-transition-settle). */
  still?: boolean;
}) {
  const look = useSceneLook();
  const now = stops[sel]?.scene;
  const near = [
    ...new Set(
      stops
        .slice(Math.max(0, sel - 1), sel + 2)
        .flatMap((s) => (s.scene ? [s.scene.band] : [])),
    ),
  ];
  const [seen, setSeen] = useState<string[]>(near);
  const all = [...new Set([...seen, ...near])];
  if (all.length !== seen.length) setSeen(all);
  // A band goes on only once its picture has loaded, so it always rises
  // from below the map in one smooth slide, never painting partway up
  // (Rob, 2026-12-13: "snapping in partly slid up already").
  const [ready, setReady] = useState<ReadonlySet<string>>(() => new Set());
  // The scenes that have been on screen: a scene leaving that never showed
  // (it hadn't loaded) stays unseen, not popping in on its way out.
  const showing = now?.band && ready.has(now.band) ? now.band : null;
  const [shown, setShown] = useState<ReadonlySet<string>>(() => new Set());
  if (showing && !shown.has(showing)) setShown(new Set(shown).add(showing));
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {look.weather && (
        <div className="read-weather atlas-scene absolute inset-0">
          {WEATHERS.map((k) => (
            <div
              key={k}
              className={`atlas-scene-${k}`}
              data-on={now?.weather === k || undefined}
              style={still ? { transition: "none" } : undefined}
            />
          ))}
        </div>
      )}
      {look.scenes && (
        <div
          className="read-scene path-scene"
          style={{ "--settle": `${settleMs}ms` } as React.CSSProperties}
        >
          {all.map((k) => (
            <Image
              key={k}
              src={`/art/atlas/band-${k}.webp`}
              alt=""
              fill
              sizes="max(100vw, min(42.5rem, 81vh))"
              loading="eager"
              onLoad={() => setReady((r) => (r.has(k) ? r : new Set(r).add(k)))}
              data-on={(k === now?.band && ready.has(k)) || undefined}
              // (a picture still loading fades in where it sits)
              data-still={(still && k === now?.band) || undefined}
              data-unseen={(k !== now?.band && !shown.has(k)) || undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** A link when the side stop is open, else the same pill, not a link. */
function SideWay({
  href,
  className,
  children,
}: {
  href?: string;
  className: string;
  children: React.ReactNode;
}) {
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

/** Above the stop: a way off the road to each side stop after it, as a
 * medallion on an ink pill with an arrow, so it is hard to miss (Rob,
 * 2026-12-13). */
function SideLinks({
  side,
  done,
  open,
  from,
}: {
  side: SideStopCard[];
  done: Set<string>;
  /** Whether the stop it branches from is stamped. */
  open: boolean;
  /** That stop's title, for the lock line. */
  from: string;
}) {
  return (
    <ul aria-label="Side stops" className="flex flex-wrap justify-center gap-2">
      {side.map((x) => {
        const got = done.has(x.id);
        return (
          <li key={x.id}>
            <SideWay
              href={open ? `/path/${x.id}` : undefined}
              className={cn(
                "group flex items-center gap-2.5 rounded-full py-1 pr-3.5 pl-1 shadow-raised",
                open
                  ? "bg-ink text-on-ink transition-colors hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  : "border border-dashed border-rule-strong bg-surface-raised/90 text-ink-muted",
              )}
            >
              <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-surface-raised bg-surface ring-1 ring-rule-strong">
                {x.image ? (
                  <Image
                    src={x.image.src}
                    alt=""
                    width={44}
                    height={44}
                    className="size-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="block size-2.5 rotate-45 border border-ink-muted bg-surface-raised"
                  />
                )}
                {got && (
                  <span className="absolute inset-0 grid place-items-center bg-ink/45 text-on-ink">
                    <Check aria-hidden className="size-4" strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="flex flex-col text-left leading-tight">
                <span
                  className={cn(
                    "type-kicker",
                    open ? "text-on-ink/70" : "text-ink-muted",
                  )}
                >
                  Side path · {x.minutes} min
                </span>
                <span
                  className={cn(
                    "font-read text-base font-medium",
                    !open && "text-ink",
                  )}
                >
                  {x.title}
                </span>
              </span>
              {open ? (
                <ArrowRight
                  aria-hidden
                  className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                />
              ) : (
                // the why on hover, not in the pill (Rob, 2026-12-13)
                <Tip
                  focusable
                  text={`Finish “${from}” and stamp it to open this side path`}
                  className="shrink-0"
                >
                  <Lock aria-hidden className="size-4" />
                  <span className="sr-only">
                    Locked: finish “{from}” and stamp it to open this side path
                  </span>
                </Tip>
              )}
              {got && <span className="sr-only">, done</span>}
            </SideWay>
          </li>
        );
      })}
    </ul>
  );
}

function Controls({
  ref,
  stops,
  states,
  sel,
  go,
  narrow,
  roomForSound = false,
}: {
  ref?: Ref<HTMLDivElement>;
  stops: PathStop[];
  states: StopState[];
  sel: number;
  go: (i: number) => void;
  narrow: boolean;
  /** Keep the sound widget's room at the foot before it is there. */
  roomForSound?: boolean;
}) {
  const stop = stops[sel];
  const state = states[sel];
  const prev = states[sel - 1];
  // the corner sound widget sits under the foot on a phone, never over Start
  const beds = !!useSound().beds;
  const widget = beds || roomForSound;
  // Only the stops near the chosen one, with the first and the last at the
  // ends and a gap mark for the stops between (Rob, 2026-12-13: "doesnt need
  // to show every single step"); the chosen stop always in the middle, the
  // ones before it filling leftward and the ones after rightward ("the
  // current step should always be in the center").
  const span = narrow ? 2 : 4;
  const last = stops.length - 1;
  const lo = Math.max(0, sel - span);
  const hi = Math.min(last, sel + span);
  type Slot = number | "gap";
  const before: Slot[] = [
    ...(lo > 0 ? [0, ...(lo > 1 ? (["gap"] as const) : [])] : []),
    ...Array.from({ length: sel - lo }, (_, k) => lo + k),
  ];
  const after: Slot[] = [
    ...Array.from({ length: hi - sel }, (_, k) => sel + 1 + k),
    ...(hi < last ? [...(hi < last - 1 ? (["gap"] as const) : []), last] : []),
  ];
  const dot = (i: Slot, k: number) => {
    if (i === "gap")
      return (
        <span
          key={`gap-${k}`}
          aria-hidden
          className="px-0.5 font-ui text-xs text-ink-muted"
        >
          …
        </span>
      );
    const s = stops[i];
    const st = states[i];
    return (
      <button
        key={s.id}
        type="button"
        onClick={() => go(i)}
        aria-label={`Stop ${s.n}: ${s.title}${st.mastered ? ", stamped" : ""}`}
        aria-current={i === sel ? "step" : undefined}
        data-tip={s.title}
        className={cn(
          "relative grid shrink-0 place-items-center rounded-full border transition-all",
          narrow ? "size-6" : "size-7",
          i === sel
            ? "mx-1 scale-125 border-ink bg-ink text-on-ink"
            : st.mastered
              ? "border-ink bg-surface text-ink"
              : st.open
                ? "border-ink-muted bg-surface-raised text-ink-muted"
                : "border-dashed border-rule-strong bg-transparent text-ink-muted",
        )}
      >
        {/* Every dot keeps its number, stamped or not, so where you are
            reads at a glance however many are done; a stamped one adds a
            small check badge (Rob, 2026-12-13). */}
        <span
          className={cn(
            "font-ui tabular-nums",
            narrow ? "text-[0.625rem]" : "text-[0.6875rem]",
          )}
        >
          {s.n}
        </span>
        {st.mastered && (
          <span
            aria-hidden
            className={cn(
              "absolute -top-1 -right-1 grid place-items-center rounded-full border",
              // on the ink current dot an ink-outlined light badge, so it
              // never reads as a notch (Rob, 2026-12-13)
              i === sel
                ? "border-ink bg-surface-raised text-ink"
                : "border-surface-raised bg-ink text-on-ink",
              narrow ? "size-3" : "size-3.5",
            )}
          >
            <Check className="size-2" strokeWidth={4} />
          </span>
        )}
      </button>
    );
  };
  const arrow =
    "grid size-10 shrink-0 place-items-center rounded-full border border-rule-strong bg-surface-raised text-ink transition-colors hover:border-ink disabled:opacity-40 disabled:hover:border-rule-strong";
  return (
    <div
      ref={ref}
      className={cn(
        "relative border-t border-rule bg-surface-raised/90 px-4 py-4 backdrop-blur-sm sm:px-6",
        widget && "pb-22 lg:pb-4",
      )}
    >
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <button
          type="button"
          className={arrow}
          onClick={() => go(sel - 1)}
          disabled={sel === 0}
          aria-label="Previous stop"
        >
          <ChevronLeft className="size-5" />
        </button>
        <ol className="grid min-w-0 flex-1 grid-cols-[1fr_auto_1fr] items-center gap-1 py-1.5 sm:gap-1.5">
          <li className="flex items-center justify-end gap-1 sm:gap-1.5">
            {before.map(dot)}
          </li>
          <li>{dot(sel, -1)}</li>
          <li className="flex items-center justify-start gap-1 sm:gap-1.5">
            {after.map(dot)}
          </li>
        </ol>
        <button
          type="button"
          className={arrow}
          onClick={() => go(sel + 1)}
          disabled={sel === stops.length - 1}
          aria-label="Next stop"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="mt-4 flex justify-center">
        {state.open ? (
          <Link
            href={`/path/${stop.id}`}
            className={buttonClass("primary", "lg")}
          >
            {state.mastered
              ? "Walk it again"
              : state.collected > 0
                ? "Keep walking"
                : "Walk the path"}
            <ArrowRight className="size-4" />
          </Link>
        ) : (
          <p className="inline-flex items-center gap-2 rounded-full border border-dashed border-rule-strong px-5 py-3 text-center font-ui text-sm text-ink-muted">
            <Lock className="size-4 shrink-0" />
            {prev
              ? `Finish “${stops[sel - 1].title}” and stamp it to open this stop.`
              : "Not open yet."}
          </p>
        )}
      </div>
    </div>
  );
}
