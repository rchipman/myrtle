"use client";

import { useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

/**
 * The two slim bars over the head and foot of the window on the move from one
 * Path stop to the next (path-step-transition-settle). They start at nothing
 * at the window's edges and grow in as the deck slides down, one motion with
 * it (Rob, 2026-12-28: "the lightbox should grow to cover, rather than be
 * fully covering upon the first steps deck slide out"), and are full as the
 * board is uncovered. The board takes them over at that size, so they never
 * close in over a board already shown: Rob saw that as a second letterboxing.
 *
 * The deck and the board are two pages, so the growing pair is drawn straight
 * on the body, where it outlives the first page; the board's own pair replaces
 * it in the same frame. Dark in both themes, as the Atlas's watch mode bars
 * are (globals.css).
 */

/** Each bar's share of the window's height, the Atlas watch mode's 9vh. */
export const BAR = 0.09;

const SIDES = ["top", "foot"] as const;
type Side = (typeof SIDES)[number];
const height = `${BAR * 100}dvh`;
const barClass = (side: Side) =>
  cn(
    "fixed inset-x-0 z-[80] flex items-center justify-center overflow-hidden bg-ink px-4",
    side === "top" ? "top-0" : "bottom-0",
  );

let growing: HTMLElement[] = [];

/** The deck is going down: the bars grow in beside it, in step. */
export function growBars(move: { duration: number; easing: string }) {
  dropBars();
  growing = SIDES.map((side) => {
    const el = document.createElement("div");
    el.dataset.letterbox = side;
    el.dataset.theme = "parchment";
    el.ariaHidden = "true";
    el.className = barClass(side);
    el.style.height = height;
    document.body.append(el);
    el.animate({ height: ["0", height] }, move);
    return el;
  });
}

/** The board has its own bars up, or the move was left. */
export function dropBars() {
  for (const el of growing) el.remove();
  growing = [];
}

/** The board's bars, full from its first frame; the journey line rides in the
 * foot. They take the tap that skips the move. */
export function Letterbox({ line }: { line: string | null }) {
  useLayoutEffect(dropBars, []);
  return createPortal(
    SIDES.map((side) => (
      <div
        key={side}
        data-letterbox={side}
        data-theme="parchment"
        aria-hidden={side === "top" ? true : undefined}
        className={barClass(side)}
        style={{ height }}
      >
        {side === "foot" && line && (
          <p
            className="letterbox-line type-ui-caption text-on-ink/80"
            role="status"
          >
            {line}
          </p>
        )}
      </div>
    )),
    document.body,
  );
}
