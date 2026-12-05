"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Settings = {
  size: string;
  leading: string;
  measure: string;
  face: string;
  scripture: string;
  align: string;
  dropcaps: string;
  contrast: string;
};

const DEFAULTS: Settings = {
  size: "3",
  leading: "normal",
  measure: "medium",
  face: "serif",
  scripture: "classic",
  align: "left",
  dropcaps: "on",
  contrast: "normal",
};

const CONTROLS: Array<{
  key: keyof Settings;
  label: string;
  options: string[];
}> = [
  { key: "size", label: "Size", options: ["1", "2", "3", "4", "5", "6", "7"] },
  {
    key: "leading",
    label: "Line spacing",
    options: ["compact", "normal", "relaxed"],
  },
  {
    key: "measure",
    label: "Line length",
    options: ["narrow", "medium", "wide"],
  },
  { key: "face", label: "Typeface", options: ["serif", "sans", "legible"] },
  { key: "scripture", label: "Scripture", options: ["classic", "follow"] },
  { key: "align", label: "Alignment", options: ["left", "justify"] },
  { key: "dropcaps", label: "Drop caps", options: ["on", "off"] },
  { key: "contrast", label: "Contrast", options: ["normal", "high"] },
];

/**
 * Not the M2 Reading Settings panel — a dev harness that sets the same data
 * attributes on a scoped container, to prove every reading surface follows the
 * --read-* tokens.
 */
export function ReadingPreview({
  children,
  theme,
}: {
  children: ReactNode;
  theme: "parchment" | "ink";
}) {
  const [s, set] = useState<Settings>(DEFAULTS);
  return (
    <div>
      <div className="mb-6 grid gap-x-6 gap-y-3 rounded-xl border border-rule bg-surface p-4 font-sans text-xs sm:grid-cols-2 lg:grid-cols-4">
        {CONTROLS.map((c) => (
          <fieldset key={c.key}>
            <legend className="mb-1 font-semibold text-fg-muted">
              {c.label}
            </legend>
            <div className="flex flex-wrap gap-1">
              {c.options.map((o) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={s[c.key] === o}
                  onClick={() => set({ ...s, [c.key]: o })}
                  className={cn(
                    "rounded-full border px-2 py-0.5",
                    s[c.key] === o
                      ? "border-fill-strong bg-fill-strong text-fg-inverse"
                      : "border-rule hover:border-fg-muted",
                  )}
                >
                  {o}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div
        data-theme={theme}
        data-read-size={s.size}
        data-read-leading={s.leading}
        data-read-measure={s.measure}
        data-read-face={s.face}
        data-scripture-face={s.scripture}
        data-read-align={s.align}
        data-dropcaps={s.dropcaps}
        data-contrast={s.contrast}
      >
        {children}
      </div>
    </div>
  );
}
