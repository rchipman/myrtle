"use client";

import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { surfaceProps } from "@/lib/reading-settings";
import { useReadingSettingsOrNull } from "@/lib/use-reading-settings";

/**
 * Wraps reading content (prose, quotes, idea cards, Path sessions) so it follows
 * the reader's Reading Settings. It renders the same data-read-* attributes the
 * "Aa" panel writes to <html>; the CSS in tokens.css turns those into --read-*
 * variables, which .prose-myrtle and the text-read-* / font-read utilities use.
 *
 * Before hydration it renders no attributes and inherits the values the inline
 * boot script already put on <html>, so there is no flash of default settings.
 */
export function ReadingSurface({
  children,
  as: Tag = "div",
  className,
}: {
  children: ReactNode;
  as?: ElementType;
  className?: string;
}) {
  const settings = useReadingSettingsOrNull();
  return (
    <Tag
      className={cn(className)}
      {...(settings ? surfaceProps(settings) : undefined)}
    >
      {children}
    </Tag>
  );
}
