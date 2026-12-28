"use client";

import { useEffect, type ComponentProps } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/myrtle/button";

/**
 * Prints this page: a group's one-page plan (/groups, groups-print-handout)
 * and a key idea's page. The words are the caller's.
 */
export function PrintButton({
  children = "Print",
  variant = "secondary",
  ...props
}: Omit<ComponentProps<typeof Button>, "onClick">) {
  return (
    <Button {...props} variant={variant} onClick={() => window.print()}>
      <Printer aria-hidden className="size-4" strokeWidth={1.75} />
      {children}
    </Button>
  );
}

/**
 * Paper is white whatever the theme: while the page prints (the button or
 * the browser's own Print), it wears Parchment, so the Ink theme's pale
 * text never reaches the page; the reader's theme comes back after.
 */
export function PrintInParchment() {
  useEffect(() => {
    const root = document.documentElement;
    let was: string | undefined;
    // beforeprint can fire more than once for one print: keep the first
    const before = () => {
      was ??= root.dataset.theme;
      root.dataset.theme = "parchment";
    };
    const after = () => {
      if (was) root.dataset.theme = was;
      was = undefined;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
      // leaving the page mid-print still gives the reader's theme back
      after();
    };
  }, []);
  return null;
}
