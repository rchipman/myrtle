"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  applyPreference,
  readPreference,
  subscribePreference,
  type ThemePreference,
} from "@/lib/theme";
import { cn } from "@/lib/cn";

const OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  Icon: typeof Sun;
}> = [
  { value: "parchment", label: "Parchment", Icon: Sun },
  { value: "ink", label: "Ink", Icon: Moon },
  { value: "system", label: "Match system", Icon: Monitor },
];

/** Parchment / Ink / follow-system. Stored per device (localStorage, guarded). */
export function ThemeToggle({ className }: { className?: string }) {
  const pref = useSyncExternalStore<ThemePreference>(
    subscribePreference,
    readPreference,
    () => "system",
  );
  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={cn(
        "inline-flex rounded-full border border-rule p-0.5",
        className,
      )}
    >
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={pref === value}
          title={label}
          onClick={() => applyPreference(value)}
          className={cn(
            "inline-flex size-8 items-center justify-center rounded-full transition-colors",
            pref === value
              ? "bg-fill-strong text-fg-inverse"
              : "text-fg-muted hover:text-fg",
          )}
        >
          <Icon aria-hidden className="size-4" />
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}
