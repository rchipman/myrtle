"use client";
/**
 * The one placement for everything that floats beside the thing that opened
 * it (design review, 2026-12-15): jump sheets, notes, the player's menus and
 * the progress cards. Kept inside the screen: slid along when it would run off
 * a side edge, flipped to the other side when there is no room (Rob,
 * 2026-12-10: "edge aware"). Done in script, not with CSS anchors, which
 * older iPhones lack.
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

/** The least space kept from the screen's edge. */
const EDGE = 8;

export type Side = "above" | "below";
export type Align = "start" | "center" | "end";
/** `gap`: px between opener and popover; 4 below it, 8 above (where a thumb is).
 * `clear`: what else floats on that side (a selector), kept clear: opened
 * above, the popover sits above any of it on screen. */
export type Place = {
  side?: Side;
  align?: Align;
  gap?: number;
  clear?: string;
};

/** The part of the page on screen, in the coordinates `fixed` and
 * getBoundingClientRect use. */
export type View = { left: number; top: number; width: number; height: number };

/** What the reader sees: the visual viewport where there is one (an iPhone
 * zoomed in, or with its keyboard up, shows less than the layout), else the
 * window less its scrollbar. */
export function viewport(): View {
  const vv = window.visualViewport;
  if (vv)
    return {
      left: vv.offsetLeft,
      top: vv.offsetTop,
      width: vv.width,
      height: vv.height,
    };
  return {
    left: 0,
    top: 0,
    width: document.documentElement.clientWidth,
    height: innerHeight,
  };
}

/** The opener's edges. A DOMRect will do. */
export type Anchor = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

/**
 * Where a w×h box goes beside `b` inside `view` (pure, so it is tested): on
 * the preferred side when it fits, else the other when that fits, else the
 * side with more room; slid along the side to stay `EDGE` inside the screen.
 * `room` is the height free on the chosen side. `fit`: "cap" (a popover,
 * which scrolls: the caller caps its height to `room`) or "shift" (a card
 * that can't scroll: slid up or down until it is all on screen).
 */
export function placeIn(
  b: Anchor,
  w: number,
  h: number,
  view: View,
  {
    side = "below",
    align = "start",
    gap = side === "below" ? 4 : 8,
    fit = "cap",
  }: Place & { fit?: "cap" | "shift" } = {},
) {
  const bottom = view.top + view.height - EDGE;
  const right = view.left + view.width - EDGE;
  const below = bottom - b.bottom - gap;
  const above = b.top - gap - (view.top + EDGE);
  const fits = { below: h <= below, above: h <= above };
  const other: Side = side === "below" ? "above" : "below";
  const at: Side = fits[side]
    ? side
    : fits[other]
      ? other
      : below >= above
        ? "below"
        : "above";
  const room = Math.max(0, at === "below" ? below : above);
  const tall = fit === "cap" ? Math.min(h, room) : h;
  let top = at === "below" ? b.bottom + gap : b.top - gap - tall;
  if (fit === "shift")
    top = Math.max(view.top + EDGE, Math.min(top, bottom - h));
  const x =
    align === "start"
      ? b.left
      : align === "end"
        ? b.right - w
        : (b.left + b.right) / 2 - w / 2;
  return {
    left: Math.max(view.left + EDGE, Math.min(x, right - w)),
    top,
    room,
    at,
  };
}

/** placeIn on the screen as it is now. */
export function placeBeside(
  b: Anchor,
  w: number,
  h: number,
  place: Place & { fit?: "cap" | "shift" } = {},
) {
  return placeIn(b, w, h, viewport(), place);
}

/** The widest a floating box may be: the screen less its edges. */
export function widest() {
  return viewport().width - 2 * EDGE;
}

/** Caps a floating box at what the screen shows (a pinch zoom shows less
 * than the layout's 100vw), and at its own max-w class; call before
 * measuring it. */
export function fitWidth(el: HTMLElement) {
  el.style.maxWidth = "";
  const cap = parseFloat(getComputedStyle(el).maxWidth) || Infinity;
  el.style.maxWidth = `${Math.min(cap, widest())}px`;
}

/**
 * Places each native popover (`popover`, opened by a `popovertarget` button)
 * beside its opener while it is open. The popover is `fixed inset-auto m-0`.
 */
export function useEdgeAware(ids: string[], place: Place = {}) {
  const key = ids.join(" ");
  const { side, align, gap, clear } = place;
  useEffect(() => {
    const want = new Set(key.split(" "));
    /** The open popover's refit, to undo on close. */
    const live = new Map<HTMLElement, () => void>();
    const stop = (pop: HTMLElement) => {
      live.get(pop)?.();
      live.delete(pop);
    };
    // heard on the document in the capture phase, so a popover rendered
    // after this ran (inside a player that opens later) is placed too
    const onToggle = (e: Event) => {
      const pop = e.target as HTMLElement;
      if (!want.has(pop.id)) return;
      if ((e as ToggleEvent).newState !== "open") return stop(pop);
      open(pop);
    };
    const open = (pop: HTMLElement) => {
      stop(pop);
      const btn = document.querySelector<HTMLElement>(
        `[popovertarget="${pop.id}"]`,
      );
      if (!btn) return;
      // where the opener and the room above it were at the last fit
      let spot = "";
      const fit = () => {
        // uncapping it to measure can move its own scroll: put back below
        const scrolledTo = pop.scrollTop;
        pop.style.maxHeight = "";
        // never wider than the screen (a w-72 menu on a narrow phone)
        fitWidth(pop);
        // the popover's own cap (its max-h class), and its height uncapped by the screen
        const cap = parseFloat(getComputedStyle(pop).maxHeight) || Infinity;
        const b = btn.getBoundingClientRect();
        const room = clearOf(b, clear, side, gap);
        spot = `${b.left} ${b.top} ${room}`;
        const at = placeBeside(b, pop.offsetWidth, pop.offsetHeight, {
          side,
          align,
          gap: room,
        });
        pop.style.left = `${at.left}px`;
        pop.style.top = `${at.top}px`;
        // capped by the room, not by today's content: a sheet whose content
        // changes while open (ChapterSheet's book list) keeps growing
        pop.style.maxHeight = `${Math.min(cap, at.room)}px`;
        if (pop.scrollTop !== scrolledTo) pop.scrollTop = scrolledTo;
      };
      // refit as the content changes, for a sheet opened upward
      const ro = new ResizeObserver(() => fit());
      ro.observe(pop);
      // and as what it keeps clear of comes, goes, rises in or grows (a
      // caption mounting, sliding up, a longer one), which no observer sees
      // when it moves by transform: looked at each frame while open, refit
      // only when the room it leaves or the opener moves (a refit resets the
      // scroll)
      let raf = 0;
      const track = () => {
        raf = requestAnimationFrame(track);
        const b = btn.getBoundingClientRect();
        const now = `${b.left} ${b.top} ${clearOf(b, clear, side, gap)}`;
        if (now !== spot) fit();
      };
      // the page or a box around the opener scrolling moves it; the
      // popover's own list scrolling does not, and a refit there would
      // reset its scroll
      const scrolled = (e: Event) => {
        if (!pop.contains(e.target as Node)) fit();
      };
      fit();
      if (clear) raf = requestAnimationFrame(track);
      addEventListener("resize", fit);
      addEventListener("scroll", scrolled, true);
      // a pinch zoom or the keyboard moves what is on screen, not the window
      visualViewport?.addEventListener("resize", fit);
      visualViewport?.addEventListener("scroll", fit);
      live.set(pop, () => {
        ro.disconnect();
        cancelAnimationFrame(raf);
        removeEventListener("resize", fit);
        removeEventListener("scroll", scrolled, true);
        visualViewport?.removeEventListener("resize", fit);
        visualViewport?.removeEventListener("scroll", fit);
      });
    };
    document.addEventListener("toggle", onToggle, true);
    // opened before this ran (a tap on a page still loading opens a native
    // popover with no script): placed now, not left in the corner
    for (const id of want) {
      const pop = document.getElementById(id);
      // Safari before 17 has no :popover-open and throws on it
      if (pop?.showPopover && pop.matches(":popover-open")) open(pop);
    }
    return () => {
      document.removeEventListener("toggle", onToggle, true);
      [...live.keys()].forEach(stop);
    };
  }, [key, side, align, gap, clear]);
}

/** The gap above an opener that keeps a popover clear of what floats over
 * it there (`clear`), or the gap asked for. */
function clearOf(b: DOMRect, clear?: string, side?: Side, gap?: number) {
  if (!clear || side !== "above") return gap;
  const tops = [...document.querySelectorAll<HTMLElement>(clear)]
    .filter((el) => getComputedStyle(el).visibility !== "hidden")
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.height && r.top < b.top)
    .map((r) => r.top);
  // flush on what it clears: a gap would show the slide between them
  // (sound-popover-pause-all-follow)
  return tops.length ? b.top - Math.min(...tops) : gap;
}

/**
 * A card that floats beside a thing while it is shown (a hover card, a map
 * pin's card): portaled to <body>, so no parent's overflow, transform or
 * stacking clips it, and placed by placeBeside, kept on screen. It follows
 * its anchor each frame while shown (a pin moves as the map pans). `anchor`
 * is an element, or a box in screen coordinates (a pointer's spot).
 */
export function Floating({
  anchor,
  place,
  className,
  children,
}: {
  anchor: HTMLElement | Anchor | null;
  place?: Place & { fit?: "cap" | "shift" };
  className?: string;
  children: ReactNode;
}) {
  const card = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const { side, align, gap, fit = "shift" } = place ?? {};
  useLayoutEffect(() => {
    const el = card.current;
    if (!el || !anchor) return;
    let spot = "";
    let seen = "";
    let raf = 0;
    const track = () => {
      // what the screen shows (a pinch zoom or pan changes it): the card no
      // wider than that, nor than its own max-w class
      const v = viewport();
      const view = `${v.left} ${v.top} ${v.width} ${v.height}`;
      if (view !== seen) {
        seen = view;
        fitWidth(el);
      }
      const b =
        anchor instanceof HTMLElement ? anchor.getBoundingClientRect() : anchor;
      const now = `${view} ${b.left} ${b.top} ${b.right} ${b.bottom} ${el.offsetWidth} ${el.offsetHeight}`;
      if (now !== spot) {
        spot = now;
        const p = placeBeside(b, el.offsetWidth, el.offsetHeight, {
          side,
          align,
          gap,
          fit,
        });
        // the same spot keeps the same state: an anchor box made fresh each
        // render must not set it again
        setAt((was) =>
          was && was.left === p.left && was.top === p.top
            ? was
            : { left: p.left, top: p.top },
        );
      }
      raf = requestAnimationFrame(track);
    };
    track();
    return () => cancelAnimationFrame(raf);
  }, [anchor, side, align, gap, fit]);
  return createPortal(
    <div
      ref={card}
      data-floating
      aria-hidden
      className={cn("pointer-events-none fixed z-[90]", className)}
      style={
        at
          ? { left: at.left, top: at.top }
          : { left: 0, top: 0, visibility: "hidden" }
      }
    >
      {children}
    </div>,
    document.body,
  );
}

/** useEdgeAware for a server-rendered page: renders nothing. */
export function EdgeAware({ ids, ...place }: { ids: string[] } & Place) {
  useEdgeAware(ids, place);
  return null;
}

/** The one jump-menu pill: Chapters ▾ and Key ideas ▾ (design review, 2026-12-15). */
export const JUMP_PILL =
  "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-rule bg-surface-raised/70 px-3 type-ui-label text-ink-muted hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-focus";

/** The jump menus' floating sheet, placed by useEdgeAware. */
export const JUMP_SHEET =
  "fixed inset-auto m-0 max-h-[min(32rem,calc(100dvh-6rem))] overflow-y-auto";
