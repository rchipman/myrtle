"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { LIFT_FADE, liftFrom } from "@/lib/lift-events";
import { CAPTION_GAP, phoneFit } from "@/lib/phone-lift";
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
  fit: given,
  phone,
  caption,
  note,
  captionShown,
  closeLabel,
  onClose,
  onLeave,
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
  /**
   * On a phone, the size of the one page the stage shows: it is fitted to
   * the screen with its caption, again when the phone turns, and fades onto
   * the small one as it lands, being a page and not the cover it left.
   */
  phone?: { w: number; h: number };
  caption: { title: string; line: string };
  /** A quiet line under the caption, shown with it (the support note). */
  note?: ReactNode;
  captionShown: boolean;
  onClose: () => void;
  /** As it starts back down, so a part cut short can end as it should land. */
  onLeave?: () => void;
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
  // measured before the lift: the caption is laid out, unseen, from the start
  const words = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 0, h: 0, caption: 0 });
  const onPhone = !!phone;
  useLayoutEffect(() => {
    if (!onPhone) return;
    const measure = () =>
      setRoom({
        w: window.innerWidth,
        h: window.innerHeight,
        caption: words.current?.offsetHeight ?? 0,
      });
    measure();
    // the support note under the caption can come and go
    const seen = new ResizeObserver(measure);
    if (words.current) seen.observe(words.current);
    window.addEventListener("resize", measure);
    return () => {
      seen.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [onPhone]);
  const { fit, dy } =
    phone && room.w
      ? phoneFit(phone, room, room.caption)
      : { fit: given, dy: 0 };
  /** Where the stage sits over the small one it was lifted from. */
  const home = () => {
    if (!origin) return `scale(${0.85 * fit})`;
    const m = origin.getBoundingClientRect();
    const dx = m.left + m.width / 2 - window.innerWidth / 2;
    const up = m.top + m.height / 2 - window.innerHeight / 2;
    return `translate(${dx}px, ${up}px) rotate(${tilt}deg) scale(${origin.offsetWidth / homeWidth})`;
  };
  const [pos, setPos] = useState(() => ({ t: home(), ease: false }));
  const [leaving, setLeaving] = useState(false);
  const follow = useFollow(origin, leaving);
  /** Read by the rise below, so a refit never lifts it again on its way down. */
  const down = useRef(false);
  const close = () => {
    if (down.current) return;
    down.current = true;
    onLeave?.();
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
    if (down.current) return;
    // the badge on the small one fades first, then the stage rises
    liftFrom(origin, true);
    let raf = 0;
    const t = setTimeout(
      () => {
        raf = requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            setShown(true);
            setPos({
              t: `translate(0px, ${dy}px) rotate(0deg) scale(${fit})`,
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
  }, [fit, dy, origin, reduce]);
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
      // flex, not grid: a stage wider than the screen stays centred instead
      // of hanging off its right edge (as in LiftBook)
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      <ModalDim shown={shown && !leaving} label={closeLabel} onClose={close} />
      <div className="shrink-0" style={{ transform: follow }}>
        <div
          className="relative"
          style={{
            transform: pos.t,
            opacity: (origin && !phone) || (shown && !leaving) ? 1 : 0,
            transition: pos.ease
              ? `transform .5s cubic-bezier(.2,.7,.2,1), opacity ${
                  phone && origin
                    ? leaving
                      ? ".2s ease-in .3s"
                      : ".2s ease-out"
                    : ".4s ease-out"
                }`
              : "none",
          }}
        >
          {children}
          <div
            ref={words}
            className="pointer-events-none absolute top-full left-1/2 mt-8 origin-top -ml-[min(13rem,calc(50vw-0.75rem))] w-[min(26rem,calc(100vw-1.5rem))] text-center text-on-ink transition-[opacity,transform] duration-500"
            style={{
              opacity: captionShown && !leaving ? 1 : 0,
              transform: `${captionShown ? "" : "translateY(6px)"} ${
                phone ? `scale(${1 / fit})` : ""
              }`,
              // gone before the page nears the screen's edge on its way down
              transitionDuration: phone && leaving ? ".12s" : undefined,
              // on a phone the words keep their size whatever the page's scale
              marginTop: phone ? CAPTION_GAP / fit : undefined,
            }}
          >
            <p
              className={phone ? "text-2xl" : "text-3xl"}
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
