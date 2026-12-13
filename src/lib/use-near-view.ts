"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True once the element comes within `margin` of the screen, and stays true.
 * The maps wait for it, so a page whose map sits below the fold doesn't
 * fetch maplibre and its tiles (about 1.8 MB on Genesis) before the reader
 * scrolls near it.
 */
export function useNearView(
  ref: RefObject<Element | null>,
  margin = "800px",
): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (near || !el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setNear(true);
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}
