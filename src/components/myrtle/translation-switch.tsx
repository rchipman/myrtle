"use client";
import { useSyncExternalStore } from "react";
import {
  readTranslation,
  subscribeTranslation,
  type BibleTranslation,
} from "@/lib/translation";
import { cn } from "@/lib/cn";

const TRANSLATIONS: Array<{ id: BibleTranslation; credit: string }> = [
  { id: "BSB", credit: "Berean Standard Bible" },
  { id: "KJV", credit: "King James Version" },
];

/** The reader's site-wide choice (My Journey menu), BSB before hydration. */
export function useTranslation(): BibleTranslation {
  return useSyncExternalStore(
    subscribeTranslation,
    readTranslation,
    () => "BSB",
  );
}

/** BSB or KJV as two small pills. */
export function TranslationSwitch({
  value,
  onChange,
  label = "Bible text",
  small = false,
  fluid = false,
  className,
}: {
  value: BibleTranslation;
  onChange: (t: BibleTranslation) => void;
  label?: string;
  small?: boolean;
  /** Sized in em, to the text around it (the card's foot). */
  fluid?: boolean;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "inline-flex rounded-pill border border-rule bg-surface-raised p-0.5",
        className,
      )}
    >
      {TRANSLATIONS.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={value === t.id}
          title={t.credit}
          onClick={() => onChange(t.id)}
          className={cn(
            "inline-flex items-center rounded-pill font-ui transition-colors",
            fluid
              ? "h-[1.9em] px-[0.6em]"
              : small
                ? "h-6 px-2 text-[0.6875rem]"
                : "h-8 px-3 text-xs",
            value === t.id
              ? "bg-surface-sunken text-ink"
              : "text-ink-muted hover:text-ink",
          )}
        >
          {t.id}
        </button>
      ))}
    </div>
  );
}
