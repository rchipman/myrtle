"use client";
import { useEffect } from "react";

/**
 * Marks the element the URL hash names with `data-here`, so the idea a
 * reader just left focus mode from stands out (globals.css). CSS `:target`
 * misses client-side navigations, which change the hash without a load.
 */
export function HereMark() {
  useEffect(() => {
    const mark = () => {
      for (const el of document.querySelectorAll("[data-here]"))
        el.removeAttribute("data-here");
      const id = decodeURIComponent(location.hash.slice(1));
      if (id) document.getElementById(id)?.setAttribute("data-here", "");
    };
    mark();
    window.addEventListener("hashchange", mark);
    return () => window.removeEventListener("hashchange", mark);
  }, []);
  return null;
}
