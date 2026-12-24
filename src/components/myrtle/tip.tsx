"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

import { fitWidth, placeBeside } from "./edge-aware";

/** Gap between a thing and its tip. */
const GAP = 8;

/**
 * The tooltip's looks, kept from the tooltips it replaced (Rob, 2026-12-13:
 * "preserve the looks of the existing tooltips though, so variations"):
 * panel, the light card the graphs used; ink, the dark label an uncollected
 * card shows. Chosen per thing with `data-tip-tone`.
 */
export const TIP_TONES = {
  panel:
    "rounded-lg border border-rule bg-surface-raised px-2.5 py-1.5 font-sans text-xs leading-snug text-ink shadow-lift",
  ink: "rounded-md bg-ink px-3 py-2 text-left font-ui text-xs leading-snug text-on-ink shadow-raised",
} as const;
export type TipTone = keyof typeof TIP_TONES;
/** The quieter second line, per look. */
const NOTE: Record<TipTone, string> = {
  panel: "text-ink-muted",
  ink: "opacity-80",
};

/** Whether the popover this thing opens is open now: its tip would only
 * stand beside the menu like a stray card (tooltip-hide-on-open). */
function opensOpenPopover(mark: HTMLElement) {
  const id = mark.getAttribute("popovertarget");
  const pop = id ? document.getElementById(id) : null;
  // Safari before 17 has no :popover-open and throws on it
  if (!pop?.showPopover) return false;
  return pop.matches(":popover-open");
}

type Shown = { text: string; note?: string; tone: TipTone; rect: DOMRect };

/**
 * Myrtle's one tooltip, in place of the browser's own title (Rob,
 * 2026-12-13: "each piece should have a real tooltip"; "we have tons of
 * tooltips, so we should make a shared tooltip component"; "lets unify the
 * tooltips"). Mounted once, in the root layout: anything on any page with
 * `data-tip` (and, for a second quieter line, `data-tip-note`) gets it,
 * server-rendered or not, so a graph's marks and an icon button alike need
 * only the attribute. Shown while the thing is hovered or keyboard-focused,
 * portaled to <body> so no overflow or transform clips it, set above (below
 * if there is no room) and kept inside the screen at the sides. Never write
 * `title=` on an element for a tooltip; write `data-tip=`.
 */
export function TipLayer() {
  const tipEl = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<Shown | null>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    const show = (e: Event) => {
      const mark = (e.target as Element | null)?.closest?.<HTMLElement>(
        "[data-tip]",
      );
      if (!mark) return;
      const text = mark.dataset.tip;
      if (!text) return;
      // a tap or click focuses its button too: only keyboard focus shows
      // the tip, so none is left up after a tap (dive-narration-player)
      if (
        e.type === "focusin" &&
        !(e.target as Element).matches?.(":focus-visible")
      )
        return;
      if (opensOpenPopover(mark)) {
        // moving straight from another tip to this button: that one goes
        setTip(null);
        setAt(null);
        return;
      }
      setTip({
        text,
        note: mark.dataset.tipNote,
        tone: mark.dataset.tipTone === "ink" ? "ink" : "panel",
        rect: mark.getBoundingClientRect(),
      });
      setAt(null);
    };
    const hide = (e: Event) => {
      const to = (e as PointerEvent | FocusEvent)
        .relatedTarget as Element | null;
      if (to?.closest?.("[data-tip]")) return;
      setTip(null);
      setAt(null);
    };
    const away = () => {
      setTip(null);
      setAt(null);
    };
    // a popover opening takes the tip of its button away (toggle doesn't
    // bubble: heard in the capture phase)
    const opened = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") away();
    };
    document.addEventListener("toggle", opened, true);
    document.addEventListener("pointerover", show);
    document.addEventListener("focusin", show);
    document.addEventListener("pointerout", hide);
    document.addEventListener("focusout", hide);
    document.addEventListener("pointerdown", away);
    window.addEventListener("scroll", away, { passive: true, capture: true });
    return () => {
      document.removeEventListener("toggle", opened, true);
      document.removeEventListener("pointerover", show);
      document.removeEventListener("focusin", show);
      document.removeEventListener("pointerout", hide);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("pointerdown", away);
      window.removeEventListener("scroll", away, { capture: true });
    };
  }, []);

  // Placed once the tip is drawn and its size known.
  useEffect(() => {
    const t = tipEl.current;
    if (!tip || !t) return;
    // no wider than the screen shows, then placed by the one placement
    fitWidth(t);
    const { left, top } = placeBeside(tip.rect, t.offsetWidth, t.offsetHeight, {
      side: "above",
      align: "center",
      gap: GAP,
      fit: "shift",
    });
    setAt({ left, top });
  }, [tip]);

  if (!tip) return null;
  return createPortal(
    <span
      ref={tipEl}
      role="tooltip"
      className={cn(
        "pointer-events-none fixed z-[100] max-w-[min(16rem,calc(100vw-1rem))] transition-opacity duration-100",
        tip.text.split("\n").length > 8 &&
          "max-w-[min(24rem,calc(100vw-1rem))]",
        TIP_TONES[tip.tone],
        at ? "opacity-100" : "opacity-0",
      )}
      style={{ left: at?.left ?? 0, top: at?.top ?? 0 }}
    >
      {/* one line per line of the text; a long list sits in two columns
          (Rob, 2026-12-20, on a Path's decks: "this could be laid out better") */}
      {tip.text.includes("\n") ? (
        <span
          className={cn(
            "grid tabular-nums",
            tip.text.split("\n").length > 8 && "w-max grid-flow-col gap-x-4",
          )}
          style={
            tip.text.split("\n").length > 8
              ? {
                  gridTemplateRows: `repeat(${Math.ceil(tip.text.split("\n").length / 2)}, auto)`,
                }
              : undefined
          }
        >
          {tip.text.split("\n").map((line, i) => (
            <span key={i} className="block">
              {line}
            </span>
          ))}
        </span>
      ) : (
        <span className="block tabular-nums">{tip.text}</span>
      )}
      {tip.note && (
        <span className={cn("mt-0.5 block", NOTE[tip.tone])}>{tip.note}</span>
      )}
    </span>,
    document.body,
  );
}

/**
 * A tooltip on a thing that cannot carry `data-tip` itself, as a bare icon:
 * wraps it in a span with the attribute, focusable with `focusable` so the
 * keyboard reaches the tip too.
 */
export function Tip({
  text,
  note,
  tone,
  focusable,
  className,
  children,
}: {
  text: string;
  note?: string;
  tone?: TipTone;
  focusable?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      data-tip={text}
      data-tip-note={note}
      data-tip-tone={tone}
      tabIndex={focusable ? 0 : undefined}
      className={cn(
        "inline-flex rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        className,
      )}
    >
      {children}
    </span>
  );
}
