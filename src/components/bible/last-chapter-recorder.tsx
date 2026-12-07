"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { recordLastChapter } from "@/lib/last-chapter";

/** Remembers this chapter for the My Journey menu's "pick up" links. */
export function LastChapterRecorder({ title }: { title: string }) {
  const href = usePathname();
  useEffect(() => {
    recordLastChapter({ href, title });
  }, [href, title]);
  return null;
}
