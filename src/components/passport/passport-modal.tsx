"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { LIFT_FADE, liftFrom } from "@/lib/lift-events";
import { SINGLE_BELOW, isPhoneLift, leafOf } from "@/lib/phone-lift";
import { cn } from "@/lib/cn";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ModalClose,
  ModalDim,
  useFollow,
} from "@/components/progress/modal-chrome";
import { FlipPassport, PlainCover } from "./flip-passport";
import { ARCS, passportPages, type Arc } from "./arcs";
import { openingPage } from "./path-arcs";
import type { SealTier } from "./awards";
import { PassportCard, type BookWon } from "@/components/progress/journey-row";

/** The small cover's width, in px; its height keeps the passport's 260 by 370. */
const MINI = 84;

/** The room the page arrows take below the book, in px at scale 1. */
const NAV = 64;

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
  openPage,
  openOnHash,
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
  /** On a phone, the page it opens at: the reader's arc's (2 is the first arc). */
  openPage?: number;
  /** Opens by itself when the address ends in this hash (#passport), so a review or a link lands on it open. */
  openOnHash?: string;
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
      pages={passportPages(arcs ?? ARCS)}
      openPage={openPage ?? (arcs ? openingPage(arcs) : 2 * openAt)}
      openOnHash={openOnHash}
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
      book={(turn, _settled, single) => (
        <PagedPassport
          arcs={arcs}
          seal={seal}
          bare
          openAt={single ? leafOf(turn) : turn}
          openTo={single ? undefined : turn}
          page={single ? turn : undefined}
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
  pages,
  openPage,
  underOnPhone,
  openOnHash,
}: {
  /** One page at a time only: a link set under the page arrows, at its own size (the book's scale never shrinks it onto them). */
  underOnPhone?: ReactNode;
  /** Opens by itself when the address ends in this hash. */
  openOnHash?: string;
  /** Its page count, cover to back cover: given, a phone shows one page at
   * a time (below 700px wide), turned by arrows, swipe or the arrow keys,
   * and the book is drawn a page at a time (passport-fits-phone). */
  pages?: number;
  /** One page at a time, the page to open at (the right page of openAt's spread when left out). */
  openPage?: number;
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
  /** The open book, turned to the leaf given; settled once it has landed and
   * opened. One page at a time (single), turn is the page shown, the cover
   * 0, and a PagedPassport inside turns to another. */
  book: (turn: number, settled: boolean, single?: boolean) => ReactNode;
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
  /** One page at a time: decided as it is picked up, from the screen's width. */
  const [single, setSingle] = useState(false);
  const singleRef = useRef(false);
  /** A phone: it opens straight at its page and is set down from the page it
   * is on, nothing turning by itself (stamp-animation-phone-offscreen; Rob,
   * 2026-12-26); it fades in over the small cover and out onto it. */
  const [phone, setPhone] = useState(false);
  /** The open book's scale, to hang the page arrows just below it. */
  const [scale, setScale] = useState(1);
  const last = (pages ?? 1) - 1;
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
    singleRef.current
      ? // a page at the screen's width, a little bigger than at rest, with
        // room kept for the arrows hung below and the X above
        Math.min(
          1.4,
          (window.innerWidth - 32) / w,
          (window.innerHeight - 72 - 2 * Math.max(NAV, below)) / h,
        )
      : Math.min(
          1,
          (window.innerWidth - 24) / (w * 2),
          (window.innerHeight - 48 - 2 * below) / h,
        );
  // opened by the address's hash: straight to the page, no lift or riffle
  const quick = useRef(false);
  const reduce = () =>
    quick.current ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const show = () => {
    // the badge on the little one fades first (lib/lift-events)
    liftFrom(btn.current, true);
    if (reduce()) rise();
    else later(LIFT_FADE, rise);
  };
  const rise = () => {
    const one =
      pages !== undefined &&
      window.matchMedia(`(max-width: ${SINGLE_BELOW - 1}px)`).matches;
    singleRef.current = one;
    setSingle(one);
    // not reduce(): a book opened by its hash is still set down as a phone's
    const straight =
      isPhoneLift() &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhone(straight);
    const to = one
      ? Math.min(last, openPage ?? Math.max(0, openAt * 2))
      : openAt;
    setTurn(straight ? to : 0);
    setAt({ t: from(), ease: false });
    setPhase("up");
    const k = fit();
    setScale(k);
    if (quick.current) {
      // by the address's hash: already up and open at the page, nothing moves
      quick.current = false;
      setAt({ t: `translate(0px, 0px) rotate(0deg) scale(${k})`, ease: true });
      setTurn(to);
      turnRef.current = to;
      setSettled(true);
      return;
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        // fit again: the screen may have changed height since rise began
        const now = fit();
        setScale(now);
        setAt({
          t: `translate(0px, 0px) rotate(0deg) scale(${now})`,
          ease: true,
        });
      }),
    );
    if (straight) {
      turnRef.current = to;
      later(480, () => setSettled(true));
      return;
    }
    turnRef.current = 0;
    const start = reduce() ? 0 : 560;
    const t = riffle(to, start);
    later(Math.max(reduce() ? 0 : 480, start + t), () => setSettled(true));
  };
  const hide = () => {
    if (phase !== "up") return;
    setPhase("down");
    setSettled(false);
    const wait = phone ? 0 : riffle(0);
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

  /** One page at a time: turn to a page, through the ones between. */
  const goPage = (to: number) => {
    if (phase !== "up") return;
    riffle(Math.max(0, Math.min(last, to))); // the same page: no turn
  };
  // a link or a review with the hash lands on the book already open, once
  // the reader's progress has loaded (so the latest show, with their page)
  const showNow = useRef(show);
  useEffect(() => {
    showNow.current = show;
  });
  useEffect(() => {
    if (!openOnHash || location.hash !== `#${openOnHash}`) return;
    const t = setTimeout(() => {
      quick.current = true;
      showNow.current();
    }, 300);
    return () => clearTimeout(t);
  }, [openOnHash]);
  /** Where a swipe began. */
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (phase !== "up") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide();
      if (!singleRef.current || !settled) return;
      if (e.key === "ArrowRight") goPage(turnRef.current + 1);
      if (e.key === "ArrowLeft") goPage(turnRef.current - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // the screen changes height under an open book (Safari's bars come back
  // after a scroll, a phone turns): fit it again so its top is never cut off
  useEffect(() => {
    if (phase !== "up") return;
    const refit = () => {
      const k = fit();
      setScale(k);
      setAt({ t: `translate(0px, 0px) rotate(0deg) scale(${k})`, ease: true });
    };
    const vv = window.visualViewport;
    window.addEventListener("resize", refit);
    vv?.addEventListener("resize", refit);
    return () => {
      window.removeEventListener("resize", refit);
      vv?.removeEventListener("resize", refit);
    };
    // fit reads refs and the window only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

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
          // on a phone the open page fades out onto the cover, back in its place
          visibility:
            phase === "closed" || (phone && landing) ? "visible" : "hidden",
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
            // flex, not grid: a book wider than the screen stays centred
            // instead of hanging off its right edge (passport-fits-phone)
            className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
          >
            <ModalDim shown={lifted} label="Close" onClose={hide} />
            <div style={{ transform: follow }}>
              <div
                className="relative"
                // a link in or under the book closes it: one to the page it
                // is open on (Start Genesis on Genesis 1) navigates nowhere
                onClick={(e) => {
                  if ((e.target as Element).closest("a")) hide();
                }}
                onPointerDown={(e) => {
                  if (single) swipe.current = { x: e.clientX, y: e.clientY };
                }}
                onPointerUp={(e) => {
                  const s = swipe.current;
                  swipe.current = null;
                  if (!s || !settled) return;
                  const dx = e.clientX - s.x;
                  const dy = e.clientY - s.y;
                  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy))
                    goPage(turnRef.current + (dx < 0 ? 1 : -1));
                }}
                style={{
                  width: single ? w : w * 2,
                  touchAction: single ? "pan-y" : undefined,
                  transform: at.t,
                  opacity: phone && (landing || !at.ease) ? 0 : 1,
                  // the shadow deepens as it is picked up and settles as it
                  // is set down; it scales with the book, so the resting
                  // one is the small cover's, divided by its scale
                  filter: lifted
                    ? "var(--held-shadow)"
                    : "drop-shadow(0 3px 4px rgba(40,30,10,.25)) drop-shadow(0 9px 12px rgba(40,30,10,.3))",
                  transition: at.ease
                    ? "transform .48s cubic-bezier(.2,.7,.2,1), filter .48s cubic-bezier(.2,.7,.2,1)" +
                      (phone
                        ? `, opacity .2s ${landing ? "ease-in .28s" : "ease-out"}`
                        : "")
                    : "none",
                }}
              >
                <TurnTo.Provider value={single ? goPage : null}>
                  {book(turn, settled, single)}
                </TurnTo.Provider>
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
            {single && (
              <PageNav
                at={turn}
                last={last}
                go={goPage}
                shown={settled}
                top={(h * scale) / 2 + 20}
              />
            )}
            {single && underOnPhone && (
              <div
                className={cn(
                  "absolute inset-x-0 flex justify-center transition-opacity duration-300",
                  !settled && "pointer-events-none",
                )}
                style={{
                  opacity: settled ? 1 : 0,
                  top: `calc(50% + ${(h * scale) / 2 + 20 + 44 + 16}px)`,
                }}
                onClick={(e) => {
                  if ((e.target as Element).closest("a")) hide();
                }}
              >
                {underOnPhone}
              </div>
            )}
            <ModalClose shown={lifted} label="Close" onClose={hide} />
          </div>,
          document.body,
        )}
    </>
  );
}

/**
 * One page at a time, under the book: back and on, round like the X, with
 * where it is open between (Rob, 2026-12-14: "Passport is cut off on mobile").
 * It sits outside the book's box, so the book alone is centred and the
 * buttons keep their 44px whatever the book's scale.
 */
/** The path pager's arrow (path-journey), at 44px to tap. */
const PAGE_ARROW =
  "grid size-11 shrink-0 place-items-center rounded-full border border-rule-strong bg-surface-raised text-ink transition-colors hover:border-ink disabled:opacity-40 disabled:hover:border-rule-strong";

function PageNav({
  at,
  last,
  go,
  shown,
  top,
}: {
  at: number;
  last: number;
  go: (page: number) => void;
  shown: boolean;
  /** How far below the screen's middle, in px: just under the book. */
  top: number;
}) {
  const where =
    at === 0 ? "Cover" : at === last ? "Back cover" : `${at} of ${last - 1}`;
  return (
    <div
      className={cn(
        "absolute inset-x-0 flex items-center justify-center gap-5 type-ui-label text-on-ink transition-opacity duration-300",
        !shown && "pointer-events-none",
      )}
      style={{ opacity: shown ? 1 : 0, top: `calc(50% + ${top}px)` }}
    >
      <button
        type="button"
        onClick={() => go(at - 1)}
        disabled={at === 0}
        aria-label="Previous page"
        className={PAGE_ARROW}
      >
        <ChevronLeft aria-hidden className="size-5" />
      </button>
      <span aria-live="polite" className="min-w-20 text-center tabular-nums">
        {where}
      </span>
      <button
        type="button"
        onClick={() => go(at + 1)}
        disabled={at === last}
        aria-label="Next page"
        className={PAGE_ARROW}
      >
        <ChevronRight aria-hidden className="size-5" />
      </button>
    </div>
  );
}

/** One page at a time, the page the lifted book turns to (passport-fits-phone). */
const TurnTo = createContext<((page: number) => void) | null>(null);

/** The passport in a lifted book: on a phone, its summary rows turn the page. */
function PagedPassport(props: ComponentProps<typeof FlipPassport>) {
  const go = useContext(TurnTo);
  return <FlipPassport {...props} onPage={go ?? undefined} />;
}
