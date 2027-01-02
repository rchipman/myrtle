"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { PANEL_FLOATING } from "@/lib/ui";
import { cn } from "@/lib/cn";

import { fitWidth, placeBeside, placeIn } from "./edge-aware";

/** Gap between the chip and its card. */
const GAP = 6;
/** How long the card waits after the pointer leaves, so it can cross the gap. */
const HIDE_AFTER = 150;

/**
 * The hover card beside a chip (Then & Now, mention, date), on screens with a
 * pointer: shown while the chip is hovered or keyboard-focused, and kept open
 * while the pointer is on the card itself, so its links and buttons can be
 * pressed. Portaled to <body>, so no parent's overflow, transform or stacking
 * can clip it (to the sheet, for a chip in an open <dialog>: nothing outside a
 * modal one shows above it), and placed in JS: below the chip, above it if there is more
 * room there, and kept inside the screen at the sides. Pressing the chip opens
 * the full card as a sheet (its popover, `popId`), and this one steps aside.
 */
export function ChipHoverCard({
  popId,
  children,
}: {
  /** The sheet the chip opens; the chip is the button whose popovertarget is this. */
  popId: string;
  children: ReactNode;
}) {
  const [isOpen, setOpen] = useState(false);
  const [host, setHost] = useState<Element | null>(null);
  const open = useRef(false);
  useEffect(() => {
    open.current = isOpen;
  }, [isOpen]);
  const [at, setAt] = useState<{ left: number; top: number } | null>(null);
  const card = useRef<HTMLSpanElement>(null);
  const chip = useRef<HTMLElement | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const cancel = () => window.clearTimeout(timer.current);
  const show = useCallback(() => {
    cancel();
    const sheet = document.getElementById(popId);
    if (sheet?.matches(":popover-open")) return;
    setHost(chip.current?.closest("dialog[open]") ?? null);
    setOpen(true);
  }, [popId]);
  const close = useCallback(() => {
    cancel();
    setOpen(false);
    setAt(null);
  }, []);
  // After a pause, unless the pointer is back on the chip or on the card.
  const hide = useCallback(() => {
    cancel();
    timer.current = window.setTimeout(() => {
      if (chip.current?.matches(":hover") || card.current?.matches(":hover"))
        return;
      close();
    }, HIDE_AFTER);
  }, [close]);

  // Every chip that opens this sheet: a name said several times in a
  // chapter shares one card, shown beside whichever mention is hovered.
  useEffect(() => {
    const els = [
      ...document.querySelectorAll<HTMLElement>(
        // or a link that opens no sheet, such as a footnote
        `[popovertarget="${CSS.escape(popId)}"], [data-hover-card="${CSS.escape(popId)}"]`,
      ),
    ];
    if (!els.length) return;
    chip.current = els[0];
    const hover = window.matchMedia("(hover: hover)");
    const at = (e: Event) => (chip.current = e.currentTarget as HTMLElement);
    const enter = (e: Event) => {
      if (!hover.matches) return;
      at(e);
      show();
      // already open beside another mention: move it here
      if (open.current) setAt(place(chip.current, card.current));
    };
    const leave = () => hide();
    const focus = (e: Event) => {
      if (!(e.currentTarget as HTMLElement).matches(":focus-visible")) return;
      at(e);
      show();
      if (open.current) setAt(place(chip.current, card.current));
    };
    // Focus moving into the card (its "Another") keeps it open.
    const blur = (e: FocusEvent) => {
      if (!card.current?.contains(e.relatedTarget as Node | null)) hide();
    };
    const press = () => close();
    const sheet = document.getElementById(popId);
    const toggled = () => sheet?.matches(":popover-open") && close();
    for (const el of els) {
      el.addEventListener("pointerenter", enter);
      el.addEventListener("pointerleave", leave);
      el.addEventListener("focus", focus);
      el.addEventListener("blur", blur);
      el.addEventListener("pointerdown", press);
    }
    sheet?.addEventListener("toggle", toggled);
    return () => {
      for (const el of els) {
        el.removeEventListener("pointerenter", enter);
        el.removeEventListener("pointerleave", leave);
        el.removeEventListener("focus", focus);
        el.removeEventListener("blur", blur);
        el.removeEventListener("pointerdown", press);
      }
      sheet?.removeEventListener("toggle", toggled);
      cancel();
    };
  }, [popId, show, hide, close]);

  // Escape closes it; scrolling and resizing move it with the chip.
  useEffect(() => {
    if (!isOpen) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // In a sheet the first Escape closes the card, the next the sheet.
      if (host) e.preventDefault();
      close();
    };
    const move = () => setAt(place(chip.current, card.current));
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", move, { capture: true, passive: true });
    window.addEventListener("resize", move);
    return () => {
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", move, { capture: true });
      window.removeEventListener("resize", move);
    };
  }, [isOpen, close, host]);

  // Measure before paint, so it never shows in the wrong place. The card's own
  // listeners are native: React's enter and leave events are worked out over
  // the React tree, which a portal does not match.
  useLayoutEffect(() => {
    const el = card.current;
    if (!isOpen || !el) return;
    setAt(place(chip.current, el));
    const enter = () => cancel();
    const leave = () => hide();
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
    };
  }, [isOpen, hide]);

  if (!isOpen) return null;
  return createPortal(
    <span
      ref={card}
      aria-hidden
      className={cn(
        PANEL_FLOATING,
        "then-now-pop p-3 font-ui text-sm text-ink",
      )}
      style={
        at
          ? { left: at.left, top: at.top }
          : { left: 0, top: 0, visibility: "hidden" }
      }
    >
      {children}
    </span>,
    host ?? document.body,
  );
}

/**
 * Where the card goes: under the chip's first line, starting at its left
 * edge; above the chip instead when it does not fit below and there is more
 * room above; never past the screen's sides, top or bottom (the one
 * placement, myrtle/edge-aware.tsx).
 */
export function place(
  chip: HTMLElement | null,
  card: HTMLElement | null,
): { left: number; top: number } | null {
  if (!chip || !card) return null;
  const lines = chip.getClientRects();
  const first = lines[0] ?? chip.getBoundingClientRect();
  const last = lines[lines.length - 1] ?? first;
  fitWidth(card);
  const { left, top } = placeBeside(
    {
      left: first.left,
      right: first.right,
      top: first.top,
      bottom: last.bottom,
    },
    card.offsetWidth,
    card.offsetHeight,
    { gap: GAP, fit: "shift" },
  );
  return { left, top };
}

/** The placement for a view of w×h, pure, so it can be tested. */
export function position(
  chip: { left: number; top: number; bottom: number },
  card: { w: number; h: number },
  view: { w: number; h: number },
): { left: number; top: number } {
  const { left, top } = placeIn(
    { ...chip, right: chip.left },
    card.w,
    card.h,
    { left: 0, top: 0, width: view.w, height: view.h },
    { gap: GAP, fit: "shift" },
  );
  return { left, top };
}
