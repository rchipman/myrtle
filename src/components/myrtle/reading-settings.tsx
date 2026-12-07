"use client";

import { useId, useRef, useState, useSyncExternalStore, type Ref } from "react";
import { Minus, Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  SIZES,
  resetSettings,
  updateSettings,
  type ReadingSettings,
} from "@/lib/reading-settings";
import {
  applyPreference,
  readPreference,
  subscribePreference,
  type ThemePreference,
} from "@/lib/theme";
import { useReadingSettings } from "@/lib/use-reading-settings";
import { ReadingSurface } from "./reading-surface";

type Option<T> = { value: T; label: string; style?: React.CSSProperties };

/** A labelled group of native radios: arrow keys, checked state and grouping come from the browser. */
function Segmented<T extends string>({
  label,
  hint,
  value,
  valueLabel,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: T;
  valueLabel: string;
  options: Array<Option<T>>;
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div
      role="radiogroup"
      aria-labelledby={`${id}-l`}
      aria-describedby={hint ? `${id}-h` : undefined}
    >
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span id={`${id}-l`} className="text-sm font-semibold">
          {label}
        </span>
        <span aria-hidden className="text-xs text-ink-muted">
          {valueLabel}
        </span>
      </div>
      <div className="flex rounded-xl border border-rule p-0.5">
        {options.map((o) => (
          <label key={o.value} className="relative flex-1">
            <input
              type="radio"
              name={id}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="peer sr-only"
            />
            <span
              style={o.style}
              className="flex min-h-11 cursor-pointer items-center justify-center rounded-[0.6rem] px-2 text-center text-sm text-ink-muted transition-colors peer-checked:bg-ink peer-checked:font-semibold peer-checked:text-on-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fg hover:text-fg peer-checked:hover:text-on-ink"
            >
              {o.label}
            </span>
          </label>
        ))}
      </div>
      {hint && (
        <p id={`${id}-h`} className="mt-1.5 text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={hint ? `${id}-h` : undefined}
        onClick={() => onChange(!checked)}
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-rule px-3 text-left"
      >
        <span id={`${id}-l`} className="text-sm font-semibold">
          {label}
        </span>
        <span className="flex items-center gap-2 text-xs text-ink-muted">
          {checked ? "On" : "Off"}
          <span
            aria-hidden
            className={cn(
              "relative h-6 w-10 rounded-full border transition-colors",
              checked ? "border-ink bg-ink" : "border-rule-strong bg-surface",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 size-4.5 rounded-full transition-[left]",
                checked ? "left-[1.1rem] bg-on-ink" : "left-0.5 bg-ink-muted",
              )}
            />
          </span>
        </span>
      </button>
      {hint && (
        <p id={`${id}-h`} className="mt-1.5 text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function SizeControl({
  size,
  onChange,
}: {
  size: ReadingSettings["size"];
  onChange: (n: ReadingSettings["size"]) => void;
}) {
  const id = useId();
  const min = SIZES[0];
  const max = SIZES[SIZES.length - 1];
  const step = (d: number) =>
    onChange(Math.min(max, Math.max(min, size + d)) as ReadingSettings["size"]);
  const btn =
    "inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-rule disabled:cursor-not-allowed disabled:opacity-40 enabled:hover:border-ink-muted";
  return (
    <div role="group" aria-labelledby={`${id}-l`}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span id={`${id}-l`} className="text-sm font-semibold">
          Text size
        </span>
        <span aria-live="polite" className="text-xs text-ink-muted">
          {size} of {max}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          className={btn}
          disabled={size <= min}
          onClick={() => step(-1)}
          aria-label="Smaller text"
        >
          <Minus aria-hidden className="size-4" />
        </button>
        <div aria-hidden className="flex flex-1 items-center justify-between">
          {SIZES.map((n) => (
            <span
              key={n}
              className={cn(
                "rounded-full",
                n === size
                  ? "size-3 bg-ink"
                  : n < size
                    ? "size-2 bg-ink-muted"
                    : "size-2 bg-rule-strong",
              )}
            />
          ))}
        </div>
        <button
          type="button"
          className={btn}
          disabled={size >= max}
          onClick={() => step(1)}
          aria-label="Larger text"
        >
          <Plus aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function useThemePreference(): ThemePreference {
  return useSyncExternalStore<ThemePreference>(
    subscribePreference,
    readPreference,
    () => "system",
  );
}

/** The panel's contents. Exported so the /design page can show it inline. */
export function ReadingSettingsControls() {
  const s = useReadingSettings();
  const theme = useThemePreference();
  const set = updateSettings;
  return (
    <div className="space-y-5">
      <Segmented<ThemePreference>
        label="Theme"
        value={theme}
        valueLabel={cap(theme === "system" ? "match device" : theme)}
        onChange={applyPreference}
        options={[
          { value: "parchment", label: "Parchment" },
          { value: "ink", label: "Ink" },
          { value: "system", label: "Auto" },
        ]}
      />
      <Switch
        label="High contrast"
        checked={s.contrast}
        onChange={(contrast) => set({ contrast })}
      />
      <Segmented
        label="Typeface"
        value={s.face}
        valueLabel={cap(s.face)}
        onChange={(face) => set({ face })}
        options={[
          {
            value: "serif",
            label: "Serif",
            style: {
              fontFamily: "var(--font-garamond), Georgia, serif",
              fontSize: "1.0625rem",
            },
          },
          {
            value: "sans",
            label: "Sans",
            style: { fontFamily: "var(--font-geist), system-ui, sans-serif" },
          },
          {
            value: "legible",
            label: "Legible",
            style: { fontFamily: "var(--font-legible), system-ui, sans-serif" },
          },
        ]}
      />
      <SizeControl size={s.size} onChange={(size) => set({ size })} />
      <Segmented
        label="Line spacing"
        value={s.leading}
        valueLabel={cap(s.leading)}
        onChange={(leading) => set({ leading })}
        options={[
          { value: "compact", label: "Compact" },
          { value: "normal", label: "Normal" },
          { value: "relaxed", label: "Relaxed" },
        ]}
      />
      <Segmented
        label="Line length"
        value={s.measure}
        valueLabel={cap(s.measure)}
        onChange={(measure) => set({ measure })}
        options={[
          { value: "narrow", label: "Narrow" },
          { value: "medium", label: "Medium" },
          { value: "wide", label: "Wide" },
        ]}
      />
      <Segmented
        label="Alignment"
        value={s.align}
        valueLabel={s.align === "left" ? "Left" : "Justified"}
        onChange={(align) => set({ align })}
        options={[
          { value: "left", label: "Left" },
          { value: "justify", label: "Justified" },
        ]}
      />
      <Segmented
        label="Dialogue"
        hint="How what people say is set. Words of God and of Jesus stay in gold."
        value={s.dialogue}
        valueLabel={cap(s.dialogue)}
        onChange={(dialogue) => set({ dialogue })}
        options={[
          { value: "normal", label: "Normal" },
          { value: "bold", label: "Bold" },
          { value: "italic", label: "Italic" },
        ]}
      />
      <Switch
        label="Drop caps"
        checked={s.dropcaps}
        onChange={(dropcaps) => set({ dropcaps })}
      />
      <Segmented
        label="Layout"
        hint="Paged shows idea cards one at a time. Small screens always page."
        value={s.layout}
        valueLabel={cap(s.layout)}
        onChange={(layout) => set({ layout })}
        options={[
          { value: "scroll", label: "Scroll" },
          { value: "paged", label: "Paged" },
        ]}
      />
      <Segmented
        label="Units"
        hint="For Then & Now: miles and kilograms, or cubits and shekels."
        value={s.units}
        valueLabel={cap(s.units)}
        onChange={(units) => set({ units })}
        options={[
          { value: "modern", label: "Modern" },
          { value: "ancient", label: "Ancient" },
        ]}
      />
    </div>
  );
}

function resetAll() {
  resetSettings();
  applyPreference("system");
}

/** Live sample in the current settings, so changes are visible even when the sheet covers the page. */
function Preview() {
  return (
    <ReadingSurface className="max-h-[5.5rem] overflow-hidden rounded-xl border border-rule bg-surface px-3 py-2">
      <p aria-hidden className="prose-myrtle">
        In the beginning God created the heavens and the earth.
      </p>
    </ReadingSurface>
  );
}

/**
 * Opens the reading settings sheet under `anchor` (its right edge), as a
 * popover on wide screens; on phones it slides up as a bottom sheet.
 */
export function showReadingSheet(dlg: HTMLDialogElement, anchor: DOMRect) {
  if (dlg.open) return;
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  // Wide screens: anchor under the button, right edges aligned, kept on screen.
  dlg.style.setProperty(
    "--aa-top",
    `${Math.round(Math.min(anchor.bottom + 8, Math.max(8, vh - 360)))}px`,
  );
  dlg.showModal();
  const left = Math.min(
    Math.max(8, anchor.right - dlg.offsetWidth),
    Math.max(8, vw - dlg.offsetWidth - 8),
  );
  dlg.style.setProperty("--aa-left", `${Math.round(left)}px`);
}

/**
 * The reading settings panel: a native modal <dialog>. Focus is trapped and
 * returned to whatever opened it, Escape closes, and the page behind is inert.
 * The backdrop is transparent on desktop so changes show on the page behind
 * while you adjust them. Opened with showReadingSheet.
 */
export function ReadingSettingsSheet({
  ref,
  onClose,
}: {
  ref: Ref<HTMLDialogElement>;
  onClose?: () => void;
}) {
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        // A click on the dialog element itself is a click on the backdrop.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className={cn(
        "fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full max-w-none flex-col overflow-hidden rounded-t-2xl border border-rule bg-surface-raised p-0 font-sans text-fg shadow-card open:flex backdrop:bg-black/20",
        "sm:inset-auto sm:top-(--aa-top) sm:left-(--aa-left) sm:max-h-[calc(100dvh-var(--aa-top)-1rem)] sm:w-[26rem] sm:max-w-[calc(100vw-1rem)] sm:rounded-2xl sm:backdrop:bg-transparent",
      )}
    >
      <div className="shrink-0 space-y-3 border-b border-rule px-4 pt-3 pb-3 sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="text-base font-semibold">
            Reading settings
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm underline underline-offset-4 hover:text-ink-muted"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={(e) => e.currentTarget.closest("dialog")?.close()}
              aria-label="Close reading settings"
              className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-surface-sunken"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
        </div>
        <Preview />
      </div>
      <div className="overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
        <ReadingSettingsControls />
      </div>
    </dialog>
  );
}

/** "Aa" button + the reading settings sheet (the design page; the site uses the My Journey menu). */
export function ReadingSettings({ className }: { className?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!dialogRef.current || !buttonRef.current) return;
          showReadingSheet(
            dialogRef.current,
            buttonRef.current.getBoundingClientRect(),
          );
          setOpen(true);
        }}
        className={cn(
          "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-rule px-3 transition-colors hover:border-ink-muted",
          className,
        )}
      >
        <span aria-hidden className="font-serif text-xl leading-none">
          A<span className="text-sm">a</span>
        </span>
        <span className="sr-only">Reading settings</span>
      </button>
      <ReadingSettingsSheet ref={dialogRef} onClose={() => setOpen(false)} />
    </>
  );
}
