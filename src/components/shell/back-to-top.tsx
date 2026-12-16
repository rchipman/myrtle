"use client";

import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Back to top, on every long page (Rob, 2026-12-14: "any long scrolling page
 * should have a back to top option - maybe we need a global one and a
 * registry or automatic formula to determine when it shows"). First made for
 * the Glossary (Rob, 2026-12-10: "you have to either hit the A or scroll for
 * an hour").
 *
 * The formula: a page counts as long when it is at least LONG screens tall,
 * and the button shows once the reader is SHOWN_AFTER screens down. Short
 * pages never show it. It sits at the foot of the screen, right, opposite the
 * Continue pill. The chapter reader has its own layout and never gets it.
 */
const LONG = 4;
const SHOWN_AFTER = 1.5;

/**
 * The registry: pages where it never shows, by path prefix, each with why.
 * Empty today; add a page here only when something of its own sits where
 * the button would.
 */
export const BACK_TO_TOP_OFF: { prefix: string; why: string }[] = [];

export function BackToTop({ demo = false }: { demo?: boolean }) {
  const path = usePathname();
  const off = BACK_TO_TOP_OFF.some((p) => path.startsWith(p.prefix));
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (demo || off) return;
    const on = () =>
      setShown(
        document.documentElement.scrollHeight >= innerHeight * LONG &&
          scrollY > innerHeight * SHOWN_AFTER,
      );
    on();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    // Pages grow after load (lists filled in, pictures arriving).
    const grow = new ResizeObserver(on);
    grow.observe(document.body);
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
      grow.disconnect();
    };
  }, [demo, off, path]);

  if (off) return null;
  const visible = demo || shown;
  return (
    <button
      type="button"
      onClick={() =>
        scrollTo({
          top: 0,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
        })
      }
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      data-tip="Back to top"
      data-back-to-top
      className={cn(
        "z-40 inline-flex size-11 items-center justify-center rounded-full border border-rule-strong bg-surface-raised text-ink shadow-lift transition-opacity hover:border-ink focus-visible:outline-2 focus-visible:outline-focus print:hidden",
        !demo && "fixed right-(--space-4) bottom-(--space-4)",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <ArrowUp aria-hidden className="size-5" />
      <span className="sr-only">Back to top</span>
    </button>
  );
}
