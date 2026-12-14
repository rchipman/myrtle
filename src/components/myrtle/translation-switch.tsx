"use client";
import { useSyncExternalStore } from "react";
import {
  applyTranslation,
  readTranslation,
  subscribeTranslation,
  type BibleTranslation,
} from "@/lib/translation";
import { Segmented } from "@/components/myrtle/segmented";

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

/**
 * The switch bound to the reader's site-wide choice, for a page that sets
 * every passage at once, like the echoes page's band (Rob, 2026-12-13).
 */
export function SiteTranslationSwitch(
  props: Omit<Parameters<typeof TranslationSwitch>[0], "value" | "onChange">,
) {
  return (
    <TranslationSwitch
      {...props}
      value={useTranslation()}
      onChange={applyTranslation}
    />
  );
}

/** BSB or KJV: the shared Segmented switch. */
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
    <Segmented
      label={label}
      size={fluid ? "fluid" : small ? "sm" : "md"}
      value={value}
      onChange={onChange}
      className={className}
      options={TRANSLATIONS.map((t) => ({
        value: t.id,
        label: t.id,
        title: t.credit,
      }))}
    />
  );
}
