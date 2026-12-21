"use client";
/**
 * The one placement for everything that floats beside the thing that opened
 * it (design review, 2026-12-15): jump sheets, notes, the player's menus and
 * the progress cards. Kept inside the screen: slid along when it would run off
 * a side edge, flipped to the other side when there is no room (Rob,
 * 2026-12-10: "edge aware"). Done in script, not with CSS anchors, which
 * older iPhones lack.
 */
import { useEffect } from "react";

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

/**
 * Where a w×h box goes beside `b`: on the preferred side when it fits, else
 * the other when that fits, else the side with more room. `room` is the
 * height free on the chosen side.
 */
export function placeBeside(
  b: DOMRect,
  w: number,
  h: number,
  {
    side = "below",
    align = "start",
    gap = side === "below" ? 4 : 8,
  }: Place = {},
) {
  const vw = document.documentElement.clientWidth;
  const below = innerHeight - b.bottom - gap - EDGE;
  const above = b.top - gap - EDGE;
  const fits = { below: h <= below, above: h <= above };
  const other: Side = side === "below" ? "above" : "below";
  const at: Side = fits[side]
    ? side
    : fits[other]
      ? other
      : below >= above
        ? "below"
        : "above";
  const room = at === "below" ? below : above;
  const x =
    align === "start"
      ? b.left
      : align === "end"
        ? b.right - w
        : b.left + b.width / 2 - w / 2;
  return {
    left: Math.max(EDGE, Math.min(x, vw - w - EDGE)),
    top: at === "below" ? b.bottom + gap : b.top - gap - Math.min(h, room),
    room,
  };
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
      const btn = document.querySelector<HTMLElement>(
        `[popovertarget="${pop.id}"]`,
      );
      if (!btn) return;
      // where the opener and the room above it were at the last fit
      let spot = "";
      const fit = () => {
        pop.style.maxHeight = "";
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
      fit();
      if (clear) raf = requestAnimationFrame(track);
      addEventListener("resize", fit);
      addEventListener("scroll", fit, true);
      live.set(pop, () => {
        ro.disconnect();
        cancelAnimationFrame(raf);
        removeEventListener("resize", fit);
        removeEventListener("scroll", fit, true);
      });
    };
    document.addEventListener("toggle", onToggle, true);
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
  return tops.length ? b.top - Math.min(...tops) + (gap ?? 8) : gap;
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
