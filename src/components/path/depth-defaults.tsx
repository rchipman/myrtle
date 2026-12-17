"use client";
/**
 * For a reader who said they are new to the Bible, the "More to know" layer opens
 * by default on each page they visit, so the background is there without a
 * click. Pages are prerendered the same for everyone, so this runs after
 * hydration and only opens layers; the reader can still close any of them.
 *
 * The other depth layers have no switch (term notes are chips; context is part
 * of the text), so nothing else changes with familiarity yet.
 */
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { usePrefs } from "@/lib/prefs";

const FAMILIARITY_ASKED = false;

export function DepthDefaults() {
  const pathname = usePathname();
  const familiarity = usePrefs()?.familiarity;
  useEffect(() => {
    // off while familiarity has no question asking it (Rob, 2026-12-08:
    // "remove familiarity until it does something meaningful"), so an old
    // answer can't keep opening layers with no way to change it
    if (!FAMILIARITY_ASKED || familiarity !== "new") return;
    for (const d of document.querySelectorAll<HTMLDetailsElement>(
      'details[data-depth="deeper"]',
    ))
      d.open = true;
  }, [pathname, familiarity]);
  return null;
}
