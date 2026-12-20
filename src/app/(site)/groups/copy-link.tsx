"use client";

import { useState } from "react";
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
 * the print styles on /groups leave the weeks, stops and questions.
 */
export function PrintButton() {
  return (
    <Button variant="secondary" size="lg" onClick={() => window.print()}>
      <Printer aria-hidden className="size-4" strokeWidth={1.75} />
      Print
    </Button>
  );
}
