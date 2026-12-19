"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * One mounted copy of a place map drawn once on the server (seo-html-weight,
 * 2026-12-19). The hover card, the tap sheet and the reader panel share that
 * one map, so each copy gives its coast mask its own id when it mounts;
 * otherwise `url(#id)` would pick the first copy's mask, which may sit in a
 * closed sheet.
 */
export function MapCopy({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const uid = useId().replace(/[^\w-]/g, "");
  useLayoutEffect(() => {
    for (const mask of ref.current?.querySelectorAll("mask[id]") ?? []) {
      const old = mask.id;
      const id = `${old}-${uid}`;
      mask.id = id;
      for (const use of ref.current!.querySelectorAll(`[mask="url(#${old})"]`))
        use.setAttribute("mask", `url(#${id})`);
    }
  }, [uid]);
  return (
    <span ref={ref} className={cn("block", className)}>
      {children}
    </span>
  );
}
