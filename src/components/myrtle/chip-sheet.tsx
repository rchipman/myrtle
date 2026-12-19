"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

/**
 * The sheet a chip opens (Then & Now, mention, date): a native popover,
 * empty in the page's HTML until it first opens, so a page carries its
 * names' and words' cards as data once, not as markup that search engines
 * read as the page's own text (seo-html-weight, 2026-12-19). The content
 * mounts in the popover's beforetoggle, before the browser shows it, and
 * stays mounted after, so a second open is instant.
 */
export function ChipSheet({
  popId,
  children,
}: {
  /** Unique on the page; the chips' popovertarget. */
  popId: string;
  children: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    // no popover support (Safari before 17): the chip can't open it anyway,
    // and :popover-open would throw
    if (!el || shown || !("showPopover" in el)) return;
    // opened before the page hydrated
    if (el.matches(":popover-open")) {
      setShown(true);
      return;
    }
    const open = (e: Event) => {
      if ((e as ToggleEvent).newState === "open")
        flushSync(() => setShown(true));
    };
    el.addEventListener("beforetoggle", open);
    return () => el.removeEventListener("beforetoggle", open);
  }, [shown]);
  return (
    <span
      ref={ref}
      id={popId}
      popover="auto"
      role="dialog"
      aria-labelledby={`${popId}-h`}
      className="context-sheet border-rule bg-surface-raised font-ui text-ink"
    >
      {shown && children}
    </span>
  );
}
