"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** In focus mode, Escape leaves: it goes where the top bar's X goes. */
export function EscapeTo({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // An open popover or dialog takes Escape for itself.
      if (document.querySelector(":popover-open, dialog[open]")) return;
      router.push(href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [href, router]);
  return null;
}
