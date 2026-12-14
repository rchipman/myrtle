"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Jump, Meter } from "@/components/myrtle/book-progress";
import { cn } from "@/lib/cn";
import { PANEL_FLOATING } from "@/lib/ui";

/** What one thing on the row shows when pressed: how far, and where to pick up. */
export type PopInfo = {
  title: string;
  /** "Deck", "Book", "Passport": a small word beside the title. */
  kind: string;
  meters: Array<{ label: string; n: number; of: number }>;
  jumps: Array<{ href: string; label: string }>;
  /** A line under the meters: "Finished", "Not started yet". */
  note?: string;
};

/** Gap between the thing and its card, and the least space kept from the screen's edge. */
const GAP = 10;
const EDGE = 8;

/**
 * A card, a spine or a passport that opens its progress when pressed. The
 * card is portaled to <body>, so the row's clipping can't cut it, and placed
 * before paint: centred above the thing, below it when there's no room above,
 * never past the screen's edges (as the Read shelf's spine card). Escape, a
 * press elsewhere, scrolling or resizing closes it.
 */
export function Poppable({
  info,
  children,
  className,
  lift,
}: {
  info: PopInfo;
  children: ReactNode;
  className?: string;
  /** A fanned card or passport: rises on hover like a book on the shelf, and stays up while open. */
  lift?: boolean;
}) {
  /** The pressed thing while its card is open. */
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = anchor !== null;
  const id = useId();
  const close = useCallback(() => setAnchor(null), []);
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={(e) => {
          const el = e.currentTarget;
          setAnchor((a) => (a ? null : el));
        }}
        className={cn(
          "block cursor-pointer rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          lift &&
            "rounded-xl transition-[translate,filter] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:-translate-y-2 hover:drop-shadow-[0_10px_8px_rgb(0_0_0/0.28)] focus-visible:-translate-y-2 aria-expanded:-translate-y-4 aria-expanded:drop-shadow-[0_14px_12px_rgb(0_0_0/0.3)]",
          className,
        )}
      >
        {children}
        {/* Named by what it shows (WCAG 2.5.3, label in name), then this. */}
        <span className="sr-only">, progress</span>
      </button>
      {anchor && (
        <PopCard id={id} info={info} anchor={anchor} onClose={close} />
      )}
    </>
  );
}

function PopCard({
  id,
  info,
  anchor,
  onClose,
}: {
  id: string;
  info: PopInfo;
  anchor: HTMLElement;
  onClose: () => void;
}) {
  return (
    <Popover
      id={id}
      anchor={anchor}
      onClose={onClose}
      label={info.title}
      className="w-[min(18.75rem,calc(100vw-1rem))] px-4 py-3"
    >
      <p className="flex items-baseline justify-between gap-3">
        <span className="font-reading text-lg leading-snug">{info.title}</span>
        <span className="shrink-0 text-xs text-ink-muted">{info.kind}</span>
      </p>
      <div className="mt-2 space-y-1.5 border-t border-rule pt-2.5">
        {info.meters.map((m) => (
          <Meter key={m.label} label={m.label} n={m.n} of={m.of} />
        ))}
      </div>
      {info.note && <p className="mt-2 text-ink-muted">{info.note}</p>}
      {info.jumps.length > 0 && (
        <div className="mt-2.5 space-y-1 border-t border-rule pt-2">
          {info.jumps.map((j) => (
            <Jump key={j.label} href={j.href}>
              {j.label}
            </Jump>
          ))}
        </div>
      )}
    </Popover>
  );
}

/**
 * A floating card tied to the thing that opened it: portaled to <body> and
 * placed before paint on the preferred side (above, or below), flipping when
 * there's no room, and never past the screen's edges. Escape, a press
 * elsewhere, scrolling or resizing closes it.
 */
export function Popover({
  id,
  anchor,
  onClose,
  label,
  side = "above",
  className,
  children,
}: {
  id: string;
  anchor: HTMLElement;
  onClose: () => void;
  label: string;
  side?: "above" | "below";
  className?: string;
  children: ReactNode;
}) {
  const card = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = card.current;
    if (!el) return;
    const r = anchor.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const above = r.top - GAP - h;
    const below = r.bottom + GAP;
    const fitsAbove = above >= EDGE;
    const fitsBelow = below + h <= vh - EDGE;
    let top =
      side === "above"
        ? fitsAbove || !fitsBelow
          ? above
          : below
        : fitsBelow || !fitsAbove
          ? below
          : above;
    top = Math.min(Math.max(top, EDGE), Math.max(EDGE, vh - EDGE - h));
    const left = Math.min(
      Math.max(r.left + r.width / 2 - w / 2, EDGE),
      Math.max(EDGE, vw - EDGE - w),
    );
    setAt({ left, top });
  }, [anchor, side, children]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      onClose();
      anchor.focus();
    };
    // A press outside both the card and its thing closes it; the thing's own
    // click toggles it.
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!card.current?.contains(t) && !anchor.contains(t)) onClose();
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down);
    // Scrolling the page closes it; scrolling inside the card doesn't.
    const scroll = (e: Event) => {
      if (!card.current?.contains(e.target as Node)) onClose();
    };
    window.addEventListener("scroll", scroll, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", onClose);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", down);
      window.removeEventListener("scroll", scroll, { capture: true });
      window.removeEventListener("resize", onClose);
    };
  }, [anchor, onClose]);
  return createPortal(
    <div
      ref={card}
      id={id}
      role="dialog"
      aria-label={label}
      className={cn(
        cn(PANEL_FLOATING, "fixed z-50 font-ui text-sm text-ink"),
        className,
      )}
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
