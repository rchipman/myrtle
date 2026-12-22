"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LIFT_FADE, liftFrom } from "@/lib/lift-events";
import { ModalClose, ModalDim, useFollow } from "./modal-chrome";

/**
 * The frame every celebration shares (Rob, 2026-12-12): the page dims, the
 * thing won lifts from where it lies on the page to the middle, plays its
 * part, and is set back down where it came from when closed. The caption
 * hangs below it, outside its box, so the thing alone is centred and lands
 * back exactly where it left. Clicking anywhere but the thing closes it (Rob:
 * no button under the caption), as does the X, styled as the deck modal's.
 */
export function LiftShell({
  origin,
  tilt = -2,
  homeWidth,
  fit,
  caption,
  note,
  captionShown,
  closeLabel,
  onClose,
  closeAt,
  children,
}: {
  /** The small one on the page it is lifted from and set back on; else it rises in the middle. */
  origin?: HTMLElement | null;
  /** How crooked the small one lies, in degrees. */
  tilt?: number;
  /** The width, in the stage's own px, of what matches `origin` (centred in the stage). */
  homeWidth: number;
  /** The stage's scale in the middle of the screen. */
  fit: number;
  caption: { title: string; line: string };
  /** A quiet line under the caption, shown with it (the support note). */
  note?: ReactNode;
  captionShown: boolean;
  onClose: () => void;
  /** Sets itself back down on its own this many ms after it lifts. */
  closeAt?: number;
  /** Names the X for screen readers, e.g. "Back to my decks". */
  closeLabel: string;
  /** The stage, at its own size, centred on the screen. */
  children: ReactNode;
}) {
  const [reduce] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [shown, setShown] = useState(false);
  /** Where the stage sits over the small one it was lifted from. */
  const home = () => {
    if (!origin) return `scale(${0.85 * fit})`;
    const m = origin.getBoundingClientRect();
    const dx = m.left + m.width / 2 - window.innerWidth / 2;
    const dy = m.top + m.height / 2 - window.innerHeight / 2;
    return `translate(${dx}px, ${dy}px) rotate(${tilt}deg) scale(${origin.offsetWidth / homeWidth})`;
  };
  const [pos, setPos] = useState(() => ({ t: home(), ease: false }));
  const [leaving, setLeaving] = useState(false);
  const follow = useFollow(origin, leaving);
  const close = () => {
    if (leaving) return;
    setLeaving(true);
    setPos({ t: home(), ease: true });
    setTimeout(
      () => {
        liftFrom(origin, false);
        onClose();
      },
      reduce ? 0 : 500,
    );
  };
  useEffect(() => {
    // the badge on the small one fades first, then the stage rises
    liftFrom(origin, true);
    let raf = 0;
    const t = setTimeout(
      () => {
        raf = requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            setShown(true);
            setPos({
              t: `translate(0px, 0px) rotate(0deg) scale(${fit})`,
              ease: true,
            });
          }),
        );
      },
      origin && !reduce ? LIFT_FADE : 0,
    );
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
    };
  }, [fit, origin, reduce]);
  // set down for good however it goes (a page change mid-lift)
  useEffect(() => () => liftFrom(origin, false), [origin]);
  useEffect(() => {
    if (closeAt === undefined) return;
    const t = setTimeout(close, closeAt);
    return () => clearTimeout(t);
    // once, from the lift
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={caption.title}
      className="fixed inset-0 z-50 grid place-items-center"
    >
      <ModalDim shown={shown && !leaving} label={closeLabel} onClose={close} />
      <div style={{ transform: follow }}>
        <div
          className="relative"
          style={{
            transform: pos.t,
            opacity: origin || (shown && !leaving) ? 1 : 0,
            transition: pos.ease
              ? "transform .5s cubic-bezier(.2,.7,.2,1), opacity .4s ease-out"
              : "none",
          }}
        >
          {children}
          <div
            className="pointer-events-none absolute top-full left-1/2 mt-8 -ml-[min(13rem,calc(50vw-0.75rem))] w-[min(26rem,calc(100vw-1.5rem))] text-center text-on-ink transition-[opacity,transform] duration-500"
            style={{
              opacity: captionShown && !leaving ? 1 : 0,
              transform: captionShown ? "none" : "translateY(6px)",
            }}
          >
            <p
              className="text-3xl"
              style={{ fontFamily: "var(--font-im-fell), Georgia, serif" }}
            >
              {caption.title}
            </p>
            <p className="mt-2 font-reading text-on-ink/75">{caption.line}</p>
            {note && <div className="pointer-events-auto">{note}</div>}
          </div>
        </div>
      </div>
      <ModalClose
        shown={shown && !leaving}
        label={closeLabel}
        onClose={close}
      />
    </div>,
    document.body,
  );
}
