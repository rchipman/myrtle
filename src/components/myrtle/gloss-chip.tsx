"use client";

import type { ReactNode } from "react";
import { useMarks } from "@/lib/prefs";

/**
 * A marked word (a glossary name or a Then & Now word) when the reader keeps
 * them on, else just its text (Rob, 2026-12-08: "none, underline, underline +
 * icons"; lib/prefs.ts, marks; the glyphs are dropped in CSS).
 */
export function GlossChip({
  text,
  children,
}: {
  text: string;
  children: ReactNode;
}) {
  return useMarks() === "none" ? text : children;
}
