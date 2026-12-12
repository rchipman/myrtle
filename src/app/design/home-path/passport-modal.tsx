"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { FlipPassport, PlainCover } from "../passport/flip-passport";
import type { Arc } from "../passport/arcs";
import type { SealTier } from "../passport/awards";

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
}: {
  /** The Scholar seal on the cover, once earned. */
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
    const w = btn.current!.offsetWidth;
    return `translate(${dx}px, ${dy}px) rotate(${tilt}deg) scale(${w / 260})`;
  };
  const fit = () =>
    Math.min(
      1,
      (window.innerWidth - 24) / 520,
      (window.innerHeight - 96) / 370,
    );
  const reduce = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const show = () => {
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
    riffle(openAt, reduce() ? 0 : 560);
  };
  const hide = () => {
    if (phase !== "up") return;
    setPhase("down");
    const wait = riffle(0);
    later(wait, () => setAt({ t: from(), ease: true }));
    later(wait + 480, () => setPhase("closed"));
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
        aria-label={`Open your ${name} passport: ${got} of ${of} stamps`}
        style={{
          width,
          height: (width * 370) / 260,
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
          style={{ transform: `scale(${width / 260})` }}
        >
          <PlainCover
            title={name}
            seal={seal}
            look={look}
            fraction={look ? got / of : undefined}
          />
        </span>
      </button>

      {phase !== "closed" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Your ${name} passport`}
            className="fixed inset-0 z-50 grid place-items-center"
          >
            <button
              type="button"
              aria-label="Close the passport"
              onClick={hide}
              className="absolute inset-0 cursor-default bg-black/40 backdrop-blur-[2px] transition-opacity duration-500"
              style={{ opacity: phase === "up" && at.ease ? 1 : 0 }}
            />
            <div
              className="relative w-[520px]"
              style={{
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
              <FlipPassport
                arcs={arcs}
                seal={seal}
                bare
                openTo={turn}
                title={name}
                look={look}
                fraction={look ? got / of : undefined}
              />
            </div>
            <button
              type="button"
              onClick={hide}
              aria-label="Close"
              className="absolute right-4 top-4 grid size-10 place-items-center rounded-full text-white/80 transition-opacity hover:bg-white/10 hover:text-white"
              style={{ opacity: phase === "up" && at.ease ? 1 : 0 }}
            >
              <X aria-hidden className="size-6" />
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
