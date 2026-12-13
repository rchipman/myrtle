"use client";
import { useSyncExternalStore } from "react";
import {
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
