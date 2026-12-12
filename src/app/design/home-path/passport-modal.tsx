"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties } from "react";
import { X } from "lucide-react";
import { Flower } from "@/components/myrtle/brand";
import { FlipPassport } from "../passport/flip-passport";

const LEATHER = "#2f4a35";
const FOIL = "#d4b56a";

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
}: {
  name: string;
  got: number;
  of: number;
  /** The spread the modal opens at: the reader's arc. */
  openAt: number;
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
    return `translate(${dx}px, ${dy}px) rotate(-2deg) scale(${w / 260})`;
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

  return (
    <>
      <button
        type="button"
        ref={btn}
        onClick={show}
        style={{ visibility: phase === "closed" ? "visible" : "hidden" }}
        aria-label={`Open your ${name} passport: ${got} of ${of} stamps`}
        className="group shrink-0 rounded-[3px_7px_7px_3px] transition-transform -rotate-2 hover:-translate-y-1 hover:-rotate-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <span
          className="relative flex h-[7.5rem] w-[5.25rem] flex-col items-center rounded-[3px_7px_7px_3px] px-2 pt-3 text-center shadow-raised"
          style={{
            color: FOIL,
            background: `radial-gradient(120% 90% at 30% 20%, #3b5b42 0%, ${LEATHER} 55%, #233a29 100%)`,
            boxShadow:
              "inset 0 0 0 1px rgba(0,0,0,.25), inset 0 0 14px rgba(0,0,0,.35), 0 3px 8px rgba(40,30,10,.25)",
          }}
        >
          <span
            aria-hidden
            className="absolute inset-[5px] rounded-[2px] border"
            style={{ borderColor: `${FOIL}55` }}
          />
          <svg viewBox="-24 -24 48 48" width={22} height={22} aria-hidden>
            <g
              style={
                {
                  "--gilt": "transparent",
                  "--flower-line": FOIL,
                  "--flower-heart": FOIL,
                } as CSSProperties
              }
            >
              <Flower detail={false} />
            </g>
          </svg>
          <span
            className="mt-1.5 text-[0.62rem] uppercase leading-tight tracking-[0.1em]"
            style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
          >
            {name}
          </span>
          <span className="mt-auto mb-3 block h-[3px] w-[3.25rem] overflow-hidden rounded-full bg-[#d4b56a33]">
            <span
              className="block h-full rounded-full"
              style={{ width: `${(got / of) * 100}%`, background: FOIL }}
            />
          </span>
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
              className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[2px] transition-opacity duration-500"
              style={{ opacity: phase === "up" && at.ease ? 1 : 0 }}
            />
            <div
              className="relative w-[520px]"
              style={{
                transform: at.t,
                transition: at.ease
                  ? "transform .48s cubic-bezier(.2,.7,.2,1)"
                  : "none",
              }}
            >
              <FlipPassport bare openTo={turn} />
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
