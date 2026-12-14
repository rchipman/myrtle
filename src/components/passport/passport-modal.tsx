"use client";

import { LIFT_FADE, liftFrom } from "@/lib/lift-events";
import { cn } from "@/lib/cn";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  ModalClose,
  ModalDim,
  useFollow,
} from "@/components/progress/modal-chrome";
import { FlipPassport, PlainCover } from "./flip-passport";
import type { Arc } from "./arcs";
import type { SealTier } from "./awards";
import { PassportCard, type BookWon } from "@/components/progress/journey-row";

/** The small cover's width, in px; its height keeps the passport's 260 by 370. */
const MINI = 84;

/**
 * Mock (Rob, 2026-12-12): a small, plain passport cover on the home card, the
 * flower, the path's name and one foil line for the stamps so far. Clicking it
 * opens the whole passport in a modal to flip through.
 */
export function MiniPassport({
  name,
  got,
  of,
  openAt,
  look,
  tilt = -2,
  width = MINI,
  arcs,
  seal,
  won,
}: {
  /** Once every step is stamped: the cover in its metal, with the diamonds on its bar (and the sheen, in gold), as on the hub's row. */
  won?: BookWon;
  /** The Scholar seal, once earned: set on the passport's last page. */
  seal?: SealTier;
  /** The path's own parts and stamps (the Whole Story's when left out). */
  arcs?: Arc[];
  name: string;
  got: number;
  of: number;
  /** The spread the modal opens at: the reader's arc. */
  openAt: number;
  /** The path's look (leather, emblem, border), for the shelf on My Journey. */
  look?: string;
  /** How crooked it lies where it was set down, in degrees. */
  tilt?: number;
  /** The small cover's width in px. */
  width?: number;
}) {
  return (
    <LiftBook
      label={`Open your ${name} passport: ${got} of ${of} stamps`}
      title={`Your ${name} passport`}
      openAt={openAt}
      tilt={tilt}
      width={width}
      cover={
        won && look ? (
          <PassportCard
            id={look}
            title={name}
            share={got / of}
            won={won}
            width={260}
          />
        ) : (
          <PlainCover
            title={name}
            look={look}
            fraction={look ? got / of : undefined}
          />
        )
      }
      book={(turn) => (
        <FlipPassport
          arcs={arcs}
          seal={seal}
          bare
          openTo={turn}
          title={name}
          look={look}
          fraction={look ? got / of : undefined}
        />
      )}
    />
  );
}

/**
 * A small book on the page that is picked up, grows to the middle of the
 * screen and opens at a spread, leaf by leaf; Escape or a click outside sets
 * it down again. The passports and the books of the Bible on My Journey.
 */
export function LiftBook({
  label,
  title,
  openAt,
  tilt = -2,
  width = MINI,
  w = 260,
  h = 370,
  cover,
  book,
  under,
  below = under ? 72 : 0,
}: {
  /** The small book's label, as a button. */
  label: string;
  /** The open book's, as a dialog. */
  title: string;
  /** The leaf to open at. */
  openAt: number;
  tilt?: number;
  /** The small book's width in px. */
  width?: number;
  /** The full page's width and height in px. */
  w?: number;
  h?: number;
  /** The full cover, w by h; the small book is it scaled down. */
  cover: ReactNode;
  /** The open book, turned to the leaf given; settled once it has landed and opened. */
  book: (turn: number, settled: boolean) => ReactNode;
  /** Shown under the open book (a link to read on, say). */
  under?: ReactNode;
  /** How far the controls hang below the book, in px: room is kept for them.
   * They hang outside its box, so the book alone is centred and lands back
   * exactly where it left (Rob, 2026-12-12). */
  below?: number;
}) {
  const btn = useRef<HTMLButtonElement>(null);
  // closed: only the small cover; up: the full cover grown out of it to the
  // middle of the screen, then opened at the reader's arc; down: the reverse
  const [phase, setPhase] = useState<"closed" | "up" | "down">("closed");
  const [at, setAt] = useState<{ t: string; ease: boolean }>({
    t: "",
    ease: false,
  });
  const [turn, setTurn] = useState(0);
  const turnRef = useRef(0);
  /** Landed and open: the controls round it fade in only then, and out as it is set down (Rob, 2026-12-12). */
  const [settled, setSettled] = useState(false);
  /** On its way back down: it follows its place if the page is scrolled meanwhile. */
  const [landing, setLanding] = useState(false);
  const [home, setHome] = useState<HTMLElement | null>(null);
  const follow = useFollow(home, landing);
  /** Leaf by leaf through the pages between, not all at once (Rob, 2026-12-12); returns the time it takes. */
  const riffle = (to: number, start = 0) => {
    const from = turnRef.current;
    const step = to > from ? 1 : -1;
    const each = reduce() ? 0 : 300;
    let t = start;
    for (let k = from + step; step > 0 ? k <= to : k >= to; k += step) {
      const leaf = k;
      later(t, () => setTurn(leaf));
      t += each;
    }
    turnRef.current = to;
    return t - start + (from === to || reduce() ? 0 : 700 - each);
  };
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) =>
    timers.current.push(setTimeout(f, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /** Where the full cover (260 by 370, centred on screen) sits over the small one. */
  const from = () => {
    const m = btn.current!.getBoundingClientRect();
    const dx = m.left + m.width / 2 - window.innerWidth / 2;
    const dy = m.top + m.height / 2 - window.innerHeight / 2;
    // set down on the card a little crooked, 2° (Rob, 2026-12-12): the
    // bounding box of a turned cover is wider, so scale by its own width
    const bw = btn.current!.offsetWidth;
    return `translate(${dx}px, ${dy}px) rotate(${tilt}deg) scale(${bw / w})`;
  };
  const fit = () =>
    Math.min(
      1,
      (window.innerWidth - 24) / (w * 2),
      (window.innerHeight - 48 - 2 * below) / h,
    );
  const reduce = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const show = () => {
    // the badge on the little one fades first (lib/lift-events)
    liftFrom(btn.current, true);
    if (reduce()) rise();
    else later(LIFT_FADE, rise);
  };
  const rise = () => {
    setTurn(0);
    setAt({ t: from(), ease: false });
    setPhase("up");
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        setAt({
          t: `translate(0px, 0px) rotate(0deg) scale(${fit()})`,
          ease: true,
        }),
      ),
    );
    turnRef.current = 0;
    const start = reduce() ? 0 : 560;
    const t = riffle(openAt, start);
    later(Math.max(reduce() ? 0 : 480, start + t), () => setSettled(true));
  };
  const hide = () => {
    if (phase !== "up") return;
    setPhase("down");
    setSettled(false);
    const wait = riffle(0);
    later(wait, () => {
      setAt({ t: from(), ease: true });
      setHome(btn.current);
      setLanding(true);
    });
    later(wait + 480, () => {
      setPhase("closed");
      setLanding(false);
      liftFrom(btn.current, false);
    });
  };

  useEffect(() => {
    if (phase !== "up") return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const lifted = phase === "up" && at.ease;

  return (
    <>
      <button
        type="button"
        ref={btn}
        onClick={show}
        aria-label={label}
        style={{
          width,
          height: (width * h) / w,
          ["--tilt" as string]: `${tilt}deg`,
          visibility: phase === "closed" ? "visible" : "hidden",
        }}
        className="group shrink-0 overflow-hidden rounded-[1px_3px_3px_1px] shadow-[0_3px_8px_rgba(40,30,10,.28)] transition-[transform,box-shadow] duration-200 [rotate:var(--tilt)] hover:-translate-y-1 hover:[rotate:calc(var(--tilt)-1deg)] hover:shadow-[0_8px_16px_rgba(40,30,10,.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {/* the open passport's own cover, scaled down, so it lands back
            exactly as it left (Rob, 2026-12-12) */}
        <span
          aria-hidden
          className="block origin-top-left"
          style={{ transform: `scale(${width / w})` }}
        >
          {cover}
        </span>
      </button>

      {phase !== "closed" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="fixed inset-0 z-50 grid place-items-center"
          >
            <ModalDim shown={lifted} label="Close" onClose={hide} />
            <div style={{ transform: follow }}>
              <div
                className="relative"
                style={{
                  width: w * 2,
                  transform: at.t,
                  // the shadow deepens as it is picked up and settles as it
                  // is set down; it scales with the book, so the resting
                  // one is the small cover's, divided by its scale
                  filter: lifted
                    ? "drop-shadow(0 6px 8px rgba(0,0,0,.35)) drop-shadow(0 34px 44px rgba(0,0,0,.55))"
                    : "drop-shadow(0 3px 4px rgba(40,30,10,.25)) drop-shadow(0 9px 12px rgba(40,30,10,.3))",
                  transition: at.ease
                    ? "transform .48s cubic-bezier(.2,.7,.2,1), filter .48s cubic-bezier(.2,.7,.2,1)"
                    : "none",
                }}
              >
                {book(turn, settled)}
                {under && (
                  <div
                    className={cn(
                      "absolute inset-x-0 top-full mt-5 flex justify-center transition-opacity duration-300",
                      !settled && "pointer-events-none",
                    )}
                    style={{ opacity: settled ? 1 : 0 }}
                  >
                    {under}
                  </div>
                )}
              </div>
            </div>
            <ModalClose shown={lifted} label="Close" onClose={hide} />
          </div>,
          document.body,
        )}
    </>
  );
}
