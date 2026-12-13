"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  applyPreference,
  readPreference,
  subscribePreference,
  type ThemePreference,
} from "@/lib/theme";
import { Segmented } from "@/components/myrtle/segmented";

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
    <Segmented
      label="Theme"
      size="icon"
      value={pref}
      onChange={applyPreference}
      className={className}
      options={OPTIONS.map(({ value, label, Icon }) => ({
        value,
        title: label,
        label: (
          <>
            <Icon aria-hidden className="size-4" />
            <span className="sr-only">{label}</span>
          </>
        ),
      }))}
    />
  );
}
