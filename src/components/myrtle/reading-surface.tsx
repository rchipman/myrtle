import type { ElementType, ReactNode } from "react";

/** The reading defaults. Values are the data-read-* attributes documented in src/styles/tokens.css. */
export const READING_DEFAULTS = {
  size: "3",
  leading: "normal",
  measure: "medium",
  face: "serif",
  align: "left",
} as const;

export type ReadingSettings = {
  [K in keyof typeof READING_DEFAULTS]?: string;
};

/**
 * Wraps reading prose (idea bodies, book intros, passages) in the reading-token
 * attributes, so size, leading, measure, face and alignment all come from
 * tokens.css and nothing here sets a style.
 *
 * Hook for the Reading Settings panel: every surface carries `data-reading-surface`,
 * so the panel can find them (`document.querySelectorAll("[data-reading-surface]")`)
 * and rewrite the attributes, or pass `settings` from a client wrapper. The attributes
 * sit on the surface itself, so they override anything set on <html>. The panel must
 * therefore write to the surfaces, or this component must stop emitting defaults once
 * the panel owns them.
 */
export function ReadingSurface({
  children,
  settings,
  as: Tag = "div",
  className,
}: {
  children: ReactNode;
  settings?: ReadingSettings;
  as?: ElementType;
  className?: string;
}) {
  const s = { ...READING_DEFAULTS, ...settings };
  return (
    <Tag
      data-reading-surface=""
      data-read-size={s.size}
      data-read-leading={s.leading}
      data-read-measure={s.measure}
      data-read-face={s.face}
      data-read-align={s.align}
      className={className}
    >
      {children}
    </Tag>
  );
}
