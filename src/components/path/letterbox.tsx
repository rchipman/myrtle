"use client";

import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

/**
 * The two slim bars over the head and foot of the window on the move from one
 * Path stop to the next (path-step-transition-settle). They start at nothing
 * at the window's edges and grow in as the deck slides down, one motion with
 * it (Rob, 2026-12-28: "the lightbox should grow to cover, rather than be
 * fully covering upon the first steps deck slide out"), and are full as the
 * board is uncovered, so they never close in over a board already shown: Rob
 * saw that as a second letterboxing. Dark in both themes, as the Atlas's
 * watch mode bars are (globals.css).
 */

/** Each bar's share of the window's height, the Atlas watch mode's 9vh. */
export const BAR = 0.09;

const SIDES = ["top", "foot"] as const;
const height = `${BAR * 100}dvh`;

/** The board puts them up as the deck starts to slide (`move`, the deck's own
 * motion). The journey line rides in the foot and fades in once the bar is
 * full. They take the tap that skips the move. */
export function Letterbox({
  line,
  move,
}: {
  line: string | null;
  move: { duration: number; easing: string };
}) {
  const bars = useRef<Array<HTMLDivElement | null>>([]);
  useLayoutEffect(() => {
    for (const el of bars.current) el?.animate({ height: ["0", height] }, move);
    // grown once, as they come
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return createPortal(
    SIDES.map((side, i) => (
      <div
        key={side}
        ref={(el) => {
          bars.current[i] = el;
        }}
        data-letterbox={side}
        data-theme="parchment"
        aria-hidden={side === "top" ? true : undefined}
        className={cn(
          "fixed inset-x-0 z-[80] flex items-center justify-center overflow-hidden bg-ink px-4",
          side === "top" ? "top-0" : "bottom-0",
        )}
        style={{ height }}
      >
        {side === "foot" && line && (
          <p
            className="letterbox-line type-ui-caption text-on-ink/80"
            style={{ animationDelay: `${move.duration}ms` }}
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
