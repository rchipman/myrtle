"use client";

import { count } from "@/lib/analytics";
import { ExternalLink } from "lucide-react";
import { buttonClass } from "@/components/myrtle/button";

export const KOFI_URL = "https://ko-fi.com/myrtlebible";

/**
 * The one way to tip (Rob, 2026-12-14, keep-free-page): a filled button to
 * Myrtle's Ko-fi page in a new tab. A click counts once as the custom event
 * kofi_click, with nothing about the reader attached; the privacy page names
 * it. `from` says where the reader came from (support, book-end, path-end).
 */
export function KofiButton() {
  // /support?from=book-end or path-end names where the reader came from
  const where = () => {
    const f = new URLSearchParams(window.location.search).get("from");
    return f === "book-end" || f === "path-end" ? f : ("support" as const);
  };
  return (
    <a
      href={KOFI_URL}
      target="_blank"
      rel="noopener"
      onClick={() => count("kofi_click", { from: where() })}
      className={buttonClass("primary", "lg")}
    >
      Leave a tip on Ko-fi
      <ExternalLink aria-hidden className="size-4" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
