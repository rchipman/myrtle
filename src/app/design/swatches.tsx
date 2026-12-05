"use client";

import { useEffect, useRef, useState } from "react";
import { contrast, toHex } from "@/lib/contrast";

const ROLES = [
  "bg",
  "surface",
  "surface-raised",
  "surface-sunken",
  "rule",
  "rule-strong",
  "fg-subtle",
  "fg-muted",
  "fg",
  "gold",
];
const RAMP = [
  "0",
  "50",
  "100",
  "150",
  "200",
  "300",
  "400",
  "500",
  "600",
  "700",
  "800",
  "900",
  "950",
];
const TEXT_PAIRS: Array<[string, string, number]> = [
  ["fg", "bg", 4.5],
  ["fg", "surface-raised", 4.5],
  ["fg-muted", "bg", 4.5],
  ["fg-muted", "surface", 4.5],
  ["fg-subtle", "bg", 3],
  ["fg-inverse", "fill-strong", 4.5],
  ["gold", "bg", 3],
];

/** Reads the live token values inside this theme scope and reports WCAG ratios. */
export function Swatches() {
  const ref = useRef<HTMLDivElement>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!ref.current) return;
    const cs = getComputedStyle(ref.current);
    const out: Record<string, string> = {};
    for (const k of [
      ...ROLES,
      "fg-inverse",
      "fill-strong",
      ...RAMP.map((r) => `ramp-${r}`),
    ]) {
      out[k] = toHex(cs.getPropertyValue(`--${k}`)) ?? "";
    }
    setVals(out);
  }, []);
  return (
    <div ref={ref} className="space-y-5 font-sans text-xs">
      <div className="flex overflow-hidden rounded-lg border border-rule">
        {RAMP.map((r) => (
          <div key={r} className="flex-1">
            <div className="h-10" style={{ background: `var(--ramp-${r})` }} />
            <div className="px-1 py-1 text-center text-[0.625rem] text-fg-muted">
              {r}
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {ROLES.map((r) => (
          <div
            key={r}
            className="overflow-hidden rounded-md border border-rule"
          >
            <div className="h-9" style={{ background: `var(--${r})` }} />
            <div className="px-2 py-1">
              <div className="font-medium">{r}</div>
              <div className="font-mono text-fg-muted">{vals[r]}</div>
            </div>
          </div>
        ))}
      </div>
      <table className="w-full text-left">
        <caption className="sr-only">Contrast ratios</caption>
        <thead className="text-fg-muted">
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
                  {need}:1 {ratio !== null && (ratio >= need ? "✓" : "✗ FAIL")}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
