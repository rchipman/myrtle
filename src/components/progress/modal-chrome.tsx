"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The one chrome every My Journey modal wears (Rob, 2026-12-12: "unify all
 * of the modals to use the same chrome"), taken from the deck modal on the
 * decks page: a deep ink dim with a soft blur, and a round, outlined X.
 * Clicking the dim closes, as does Escape and the X.
 */
export const MODAL_DIM = "bg-ink/80 backdrop-blur-sm";

/** MODAL_DIM behind a full-screen <dialog>: the deck shelf, the scene
 * preview and the picture lightbox share it (design review, Rob 2026-12-15). */
export const MODAL_BACKDROP = "backdrop:bg-ink/80 backdrop:backdrop-blur-sm";

/** The X's look, for a modal that sets it in a header of its own. */
export const MODAL_CLOSE =
  "grid size-11 place-items-center rounded-full border border-on-ink/40 text-on-ink hover:bg-on-ink/10 focus-visible:outline-2 focus-visible:outline-focus";

/** The dim behind a lifted modal; a click on it closes. */
export function ModalDim({
  shown,
  label,
  onClose,
}: {
  shown: boolean;
  label: string;
  onClose: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      tabIndex={-1}
      onClick={onClose}
      className={cn(
        "absolute inset-0 cursor-default transition-opacity duration-500",
        MODAL_DIM,
      )}
      style={{ opacity: shown ? 1 : 0 }}
    />
  );
}

/** The X, in the top corner of a lifted modal, 44px and inside the phone's safe areas (passport-fits-phone). */
export function ModalClose({
  shown,
  label,
  onClose,
}: {
  shown: boolean;
  label: string;
  onClose: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      className={cn(
        "absolute top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] transition-opacity duration-500",
        MODAL_CLOSE,
      )}
      style={{ opacity: shown ? 1 : 0 }}
    >
      <X aria-hidden className="size-5" />
    </button>
  );
}

/**
 * While a modal is set back down, how far the place it lands on has moved
 * since the descent began, so a scroll mid-way still lands it there (Rob,
 * 2026-12-12). Wrap the descending thing in a translate by this: the descent
 * itself was aimed at where the place was, this carries it the rest.
 */
export function useFollow(origin: HTMLElement | null | undefined, on: boolean) {
  const [by, setBy] = useState({ x: 0, y: 0 });
  useEffect(() => {
    if (!on || !origin) return;
    const start = origin.getBoundingClientRect();
    const track = () => {
      const r = origin.getBoundingClientRect();
      setBy({ x: r.left - start.left, y: r.top - start.top });
    };
    window.addEventListener("scroll", track, { capture: true, passive: true });
    window.addEventListener("resize", track);
    return () => {
      window.removeEventListener("scroll", track, { capture: true });
      window.removeEventListener("resize", track);
      setBy({ x: 0, y: 0 });
    };
  }, [on, origin]);
  return `translate(${by.x}px, ${by.y}px)`;
}
