"use client";

import { useEffect, useRef, useState } from "react";
import { contrast, toHex } from "@/lib/contrast";

/** The design system's colour roles, in tokens.json order. */
const ROLES = [
  "page",
  "surface-raised",
  "surface-sunken",
  "ink",
  "ink-muted",
  "ink-faint",
  "rule",
  "rule-strong",
  "on-ink",
  "gilt",
  "sepia-veil",
  "focus",
];
// [foreground, background, minimum]; a 0 minimum is informational (decorative roles)
const TEXT_PAIRS: Array<[string, string, number]> = [
  ["ink", "page", 4.5],
  ["ink", "surface-raised", 4.5],
  ["ink-muted", "page", 4.5],
  ["ink-muted", "surface-sunken", 4.5],
  ["on-ink", "ink", 4.5],
  ["focus", "page", 3],
  ["rule-strong", "page", 0],
  ["gilt", "page", 0],
  ["ink-faint", "page", 0],
];

/** Reads the live token values inside this theme scope and reports WCAG ratios. */
export function Swatches() {
  const ref = useRef<HTMLDivElement>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!ref.current) return;
    const cs = getComputedStyle(ref.current);
    const out: Record<string, string> = {};
    for (const k of ROLES) {
      out[k] = toHex(cs.getPropertyValue(`--${k}`)) ?? "";
    }
    setVals(out);
  }, []);
  return (
    <div ref={ref} className="space-y-5 font-ui text-xs">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ROLES.map((r) => (
          <div
            key={r}
            className="overflow-hidden rounded-md border border-rule"
          >
            <div className="h-9" style={{ background: `var(--${r})` }} />
            <div className="px-2 py-1">
              <div className="font-medium">{r}</div>
              <div className="font-mono text-ink-muted">{vals[r]}</div>
            </div>
          </div>
        ))}
      </div>
      <table className="w-full text-left">
        <caption className="sr-only">Contrast ratios</caption>
        <thead className="text-ink-muted">
          <tr>
            <th className="font-medium">Text on background</th>
            <th className="font-medium">Ratio</th>
            <th className="font-medium">Needs</th>
          </tr>
        </thead>
        <tbody>
          {TEXT_PAIRS.map(([f, b, need]) => {
            const ratio =
              vals[f] && vals[b] ? contrast(vals[f], vals[b]) : null;
            return (
              <tr key={f + b} className="border-t border-rule">
                <td className="py-1">
                  <span
                    className="rounded px-1.5 py-0.5"
                    style={{ color: `var(--${f})`, background: `var(--${b})` }}
                  >
                    {f} / {b}
                  </span>
                </td>
                <td className="font-mono">{ratio ? ratio.toFixed(2) : "…"}</td>
                <td>
                  {need === 0
                    ? "decorative"
                    : `${need}:1 ${ratio !== null ? (ratio >= need ? "✓" : "✗ FAIL") : ""}`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
