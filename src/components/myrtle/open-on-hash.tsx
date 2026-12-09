"use client";

import { useEffect } from "react";

/**
 * Opens the folds (<details>) around the element the URL's hash names, so a
 * link to a picture folded away on the generated art page still lands on it.
 */
export function OpenOnHash() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id && document.getElementById(id);
      if (!el) return;
      for (
        let d = el.closest("details");
        d;
        d = d.parentElement?.closest("details") ?? null
      )
        d.open = true;
      el.scrollIntoView();
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
