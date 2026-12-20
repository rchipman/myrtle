"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Printer } from "lucide-react";
import { Button } from "@/components/myrtle/button";

/**
 * Copy this page's address, for a leader to send their group. Says "Copied"
 * for two seconds, read out by the live region; where the clipboard is
 * refused, the address stays in the line below the buttons to copy by hand.
 */
export function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const Icon = copied ? Check : Link2;
  return (
    <Button variant="secondary" size="lg" onClick={copy}>
      <Icon aria-hidden className="size-4" strokeWidth={1.75} />
      <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
    </Button>
  );
}

/**
 * Print this page as the group's one-page handout (groups-print-handout):
 * the print styles on /groups leave the weeks, stops and questions. A quiet
 * action under the weeks' heading, so the share panel keeps its one row.
 */
export function PrintButton() {
  return (
    <Button
      variant="quiet"
      className="-ml-3 print:hidden"
      onClick={() => window.print()}
    >
      <Printer aria-hidden className="size-4" strokeWidth={1.75} />
      Print this plan as a one-page handout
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
