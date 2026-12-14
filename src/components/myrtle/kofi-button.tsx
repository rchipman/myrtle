"use client";

import { track } from "@vercel/analytics";
import { ExternalLink } from "lucide-react";
import { buttonClass } from "@/components/myrtle/button";

export const KOFI_URL = "https://ko-fi.com/myrtlebible";

/**
 * The one way to tip (Rob, 2026-12-14, keep-free-page): a filled button to
 * Myrtle's Ko-fi page in a new tab. A click counts once as the custom event
 * kofi_click, with nothing about the reader attached; the privacy page names
 * it.
 */
export function KofiButton() {
  return (
    <a
      href={KOFI_URL}
      target="_blank"
      rel="noopener"
      onClick={() => track("kofi_click")}
      className={buttonClass("primary", "lg")}
    >
      Leave a tip on Ko-fi
      <ExternalLink aria-hidden className="size-4" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
