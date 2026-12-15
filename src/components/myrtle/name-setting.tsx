"use client";
import { useId, useState } from "react";
import { NAME_MAX, setName, useReaderName } from "@/lib/prefs";

/**
 * What Myrtle calls the reader (optional, kept on this device; prefs.ts).
 * Saved when the field loses focus or on Enter; empty clears it.
 */
export function NameSetting() {
  const saved = useReaderName();
  const [draft, setDraft] = useState<string | null>(null);
  const id = useId();
  const save = () => {
    if (draft !== null) setName(draft);
    setDraft(null);
  };
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 font-ui text-sm">
      <label htmlFor={id}>Your name</label>
      <input
        id={id}
        type="text"
        value={draft ?? saved ?? ""}
        placeholder="Optional"
        maxLength={NAME_MAX}
        autoComplete="given-name"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className="h-8 w-36 rounded-pill border border-rule bg-surface-raised px-3 text-base text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-focus sm:text-xs"
      />
    </div>
  );
}
