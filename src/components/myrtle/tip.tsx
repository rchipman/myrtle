"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

/** Gap between a mark and its tip, and the least space kept from the screen's edge. */
const GAP = 8;
const EDGE = 8;

type Tip = { text: string; note?: string; rect: DOMRect };

/**
 * Myrtle's one tooltip, in place of the browser's own title (Rob,
 * 2026-12-13: "each piece should have a real tooltip"; "we have tons of
 * tooltips, so we should make a shared tooltip component"). For one thing,
 * wrap it in <Tip>. For many marks, as in a graph, wrap them in it
 * and give each mark `data-tip` (and, for a second quieter line,
 * `data-tip-note`); server-rendered marks need nothing else. One tip per
 * graph, shown while a mark is hovered or keyboard-focused, portaled to
 * <body> so no overflow or transform clips it, set above the mark (below if
 * there is no room) and kept inside the screen at the sides.
 */
export function Tips({
  children,
  className,
  style,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
  as?: "div" | "figure" | "ol" | "ul" | "span";
}) {
  const box = useRef<HTMLElement>(null);
  const tipEl = useRef<HTMLSpanElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const show = (e: Event) => {
      const mark = (e.target as Element | null)?.closest<HTMLElement>(
        "[data-tip]",
      );
      if (!mark || !el.contains(mark)) return;
      setTip({
        text: mark.dataset.tip!,
        note: mark.dataset.tipNote,
        rect: mark.getBoundingClientRect(),
      });
    };
    const hide = (e: Event) => {
      const to = (e as PointerEvent | FocusEvent)
        .relatedTarget as Element | null;
      if (to && to.closest("[data-tip]") && el.contains(to)) return;
      setTip(null);
      setAt(null);
    };
    const away = () => {
      setTip(null);
      setAt(null);
    };
    el.addEventListener("pointerover", show);
    el.addEventListener("focusin", show);
    el.addEventListener("pointerout", hide);
    el.addEventListener("focusout", hide);
    window.addEventListener("scroll", away, { passive: true, capture: true });
    return () => {
      el.removeEventListener("pointerover", show);
      el.removeEventListener("focusin", show);
      el.removeEventListener("pointerout", hide);
      el.removeEventListener("focusout", hide);
      window.removeEventListener("scroll", away, { capture: true });
    };
  }, []);

  // Placed once the tip is drawn and its size known.
  useEffect(() => {
    const t = tipEl.current;
    if (!tip || !t) return;
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    const r = tip.rect;
    const vw = document.documentElement.clientWidth;
    const left = Math.min(
      Math.max(EDGE, r.left + r.width / 2 - w / 2),
      vw - EDGE - w,
    );
    const above = r.top - GAP - h;
    const top = above >= EDGE ? above : r.bottom + GAP;
    setAt({ left, top });
  }, [tip]);

  const Box = Tag as "div";
  return (
    <Box
      ref={box as React.Ref<HTMLDivElement>}
      className={className}
      style={style}
    >
      {children}
      {tip &&
        createPortal(
          <span
            ref={tipEl}
            role="tooltip"
            className={cn(
              "pointer-events-none fixed z-50 max-w-64 rounded-lg border border-rule bg-surface-raised px-2.5 py-1.5 font-sans text-xs leading-snug text-ink shadow-lift transition-opacity duration-100",
              at ? "opacity-100" : "opacity-0",
            )}
            style={{ left: at?.left ?? 0, top: at?.top ?? 0 }}
          >
            <span className="block tabular-nums">{tip.text}</span>
            {tip.note && (
              <span className="mt-0.5 block text-ink-muted">{tip.note}</span>
            )}
          </span>,
          document.body,
        )}
    </Box>
  );
}

/**
 * A tooltip on one thing: an icon, a button, a word. The thing keeps its
 * own focus; something that cannot take focus (a bare icon) gets
 * `focusable` so the keyboard reaches the tip too.
 */
export function Tip({
  text,
  note,
  focusable,
  className,
  children,
}: {
  text: string;
  note?: string;
  focusable?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tips as="span" className={cn("inline-flex", className)}>
      <span
        data-tip={text}
        data-tip-note={note}
        tabIndex={focusable ? 0 : undefined}
        className="inline-flex rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {children}
      </span>
    </Tips>
  );
}
