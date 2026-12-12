"use client";

import { useEffect, useRef } from "react";

/**
 * A holographic sheen, as on a foil trading card (Rob, 2026-12-12): drop it
 * as the last child of anything gold with position relative and overflow
 * hidden. On hover faint white streaks and a soft gleam follow the pointer. It
 * listens on the nearest button or link (else its parent), so it works on a
 * cover inside one. For the gold seal's book, deck and passport. Where the
 * cover takes no pointer (a celebration, which turns its own pages), it
 * follows the pointer over the window instead, by where the cover lies (Rob,
 * 2026-12-12: the sheen on hover at the end of a celebration too).
 */
export function FoilSheen({ radius }: { radius?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    const host = (el?.parentElement?.closest("button, a") ??
      el?.parentElement) as HTMLElement | null;
    if (!el || !host) return;
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      el.style.setProperty("--fx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--fy", `${(y * 100).toFixed(1)}%`);
    };
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      move(e);
      el.style.setProperty("--on", "1");
    };
    const leave = () => el.style.setProperty("--on", "0");
    if (getComputedStyle(host).pointerEvents === "none") {
      let over = false;
      const watch = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        const r = host.getBoundingClientRect();
        const now =
          e.clientX >= r.left &&
          e.clientX <= r.right &&
          e.clientY >= r.top &&
          e.clientY <= r.bottom;
        if (now) move(e);
        if (now !== over) {
          over = now;
          if (now) el.style.setProperty("--on", "1");
          else leave();
        }
      };
      window.addEventListener("pointermove", watch, { passive: true });
      return () => window.removeEventListener("pointermove", watch);
    }
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, []);
  return (
    <span
      ref={ref}
      aria-hidden
      /* no box of its own: a fading box would hold the layers apart from the
         leather, so they show at full strength until the fade ends and the
         blend takes hold; each layer fades itself instead */
      className="pointer-events-none contents"
    >
      {/* the streaks, white at varying strengths with the faintest warmth,
          sliding as the pointer crosses (Rob, 2026-12-12) */}
      <span
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          borderRadius: radius,
          backgroundImage:
            "linear-gradient(115deg, transparent 40%, rgba(255,252,244,.35) 44%, rgba(255,252,244,.08) 46.5%, rgba(255,252,244,.6) 49%, rgba(255,252,244,.15) 51.5%, rgba(255,252,244,.4) 54%, transparent 58%)",
          backgroundSize: "300% 300%",
          backgroundPosition: "var(--fx, 50%) var(--fy, 50%)",
          mixBlendMode: "soft-light",
          opacity: "calc(var(--on, 0) * 0.4)",
        }}
      />
      {/* the gleam where the light catches */}
      <span
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          borderRadius: radius,
          opacity: "var(--on, 0)",
          background:
            "radial-gradient(circle at var(--fx, 50%) var(--fy, 50%), rgba(255,250,230,.16) 0%, rgba(255,250,230,.045) 22%, transparent 50%)",
          mixBlendMode: "overlay",
        }}
      />
    </span>
  );
}
