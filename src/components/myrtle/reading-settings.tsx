"use client";

import { speechLegend } from "./speech-text";
import {
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type Ref,
} from "react";
import { ChevronLeft, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { SHEET } from "@/lib/ui";
import { Segmented } from "@/components/myrtle/segmented";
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
import { applyTranslation, type BibleTranslation } from "@/lib/translation";
import {
  DEFAULT_PREFS,
  setHardNotes,
  setAsides,
  setReadQuestions,
  setCaptions,
  setFollowAlong,
  setHideNudity,
  setKeepScreenOn,
  setMarks,
  setPictureTalk,
  useAsides,
  useReadQuestions,
  useCaptions,
  useHardNotes,
  useFollowAlong,
  useHideNudity,
  useKeepScreenOn,
  useMarks,
  usePictureTalk,
  type Marks,
} from "@/lib/prefs";
import { useTranslation } from "./translation-switch";
import { ReadingSurface } from "./reading-surface";
import { CloseButton } from "@/components/myrtle/close-button";

type Option<T> = { value: T; label: string; style?: React.CSSProperties };

/**
 * The settings controls share the My Journey menu's look (Rob, 2026-12-08:
 * "should look more like the main journey popover"): a plain label on the
 * left, a small pill control on the right, a muted note underneath.
 */
function Row({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="py-1.5">
      {/* A label never wraps beside its control: when both can't fit on
          one line, the control moves under the label, still on the right
          (settings-phone-tidy). A label wider than the whole row (a very
          large text size) still wraps on its own line. */}
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span id={`${id}-l`} className="max-w-full basis-[max-content]">
          {label}
        </span>
        <div className="ml-auto flex shrink-0">{children}</div>
      </div>
      {hint && (
        <p
          id={`${id}-h`}
          className="-mt-0.5 pb-1 text-xs leading-snug text-pretty text-ink-muted"
        >
          {hint}
        </p>
      )}
    </div>
  );
}

/** A labelled row holding the shared Segmented switch. Shared by every settings sheet. */
export function ChoiceRow<T extends string>({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: T;
  /** Kept for callers; the pill itself shows the choice. */
  valueLabel?: string;
  options: Array<Option<T>>;
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <Row id={id} label={label} hint={hint}>
      <Segmented
        labelledBy={`${id}-l`}
        describedBy={hint ? `${id}-h` : undefined}
        value={value}
        options={options}
        onChange={onChange}
        className="shrink-0"
      />
    </Row>
  );
}

/** A labelled on/off switch, the menu's pill switch. Shared by every settings sheet. */
export function Switch({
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
    <Row id={id} label={label} hint={hint}>
      <SwitchButton
        checked={checked}
        onChange={onChange}
        aria-labelledby={`${id}-l`}
        aria-describedby={hint ? `${id}-h` : undefined}
      />
    </Row>
  );
}

/** "Read the questions", in Settings, on a path's first slide and on a
 * stop's first question (questions-read-aloud): one switch, three places. */
export function ReadQuestionsSwitch() {
  const on = useReadQuestions();
  return (
    <Switch
      label="Read the questions"
      hint="Each question, its choices and the answer’s why, read aloud."
      checked={on}
      onChange={setReadQuestions}
    />
  );
}

/**
 * The one on/off switch (RULES.md), bare: Switch wraps it in a settings
 * row; the Atlas's Show panel uses the small size (Rob, 12-16).
 */
export function SwitchButton({
  checked,
  onChange,
  size = "md",
  disabled,
  ...aria
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  size?: "sm" | "md";
  disabled?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}) {
  const sm = size === "sm";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      {...aria}
      onClick={() => onChange(!checked)}
      className={cn(
        "inline-flex shrink-0 items-center rounded-pill border bg-surface-raised p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-default",
        sm ? "h-6 w-10" : "h-8 w-14",
        // Off as well as on, the outline and knob are 3:1 on every theme.
        checked ? "border-ink" : "border-ink-muted",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "rounded-full transition-transform motion-reduce:transition-none",
          sm ? "size-4" : "size-6",
          checked
            ? cn(sm ? "translate-x-4" : "translate-x-6", "bg-ink")
            : "bg-surface-sunken shadow-[0_0_0_1px_var(--ink-muted)]",
        )}
      />
    </button>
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
  return (
    <Row id={id} label="Text size">
      <TextSizeStepper size={size} onChange={onChange} labelledBy={`${id}-l`} />
    </Row>
  );
}

/** Smaller and larger, with a dot for each size: the sheet's row and the My Journey menu's. */
export function TextSizeStepper({
  size,
  onChange,
  labelledBy,
  label,
}: {
  size: ReadingSettings["size"];
  onChange: (n: ReadingSettings["size"]) => void;
  labelledBy?: string;
  label?: string;
}) {
  const min = SIZES[0];
  const max = SIZES[SIZES.length - 1];
  const step = (d: number) =>
    onChange(Math.min(max, Math.max(min, size + d)) as ReadingSettings["size"]);
  const btn =
    "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunken hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-focus";
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      aria-label={label}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-pill border border-rule bg-surface-raised p-0.5"
    >
      <button
        type="button"
        className={btn}
        disabled={size <= min}
        onClick={() => step(-1)}
        aria-label="Smaller text"
      >
        <Minus aria-hidden className="size-4" />
      </button>
      <span aria-hidden className="flex items-center gap-1.5">
        {SIZES.map((n) => (
          <span
            key={n}
            className={cn(
              "rounded-full",
              n === size
                ? "size-2.5 bg-ink"
                : n < size
                  ? "size-1.5 bg-ink-muted"
                  : "size-1.5 bg-rule-strong",
            )}
          />
        ))}
      </span>
      <span aria-live="polite" className="sr-only">
        {size} of {max}
      </span>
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

/** The panel's contents. Exported so the /tfl/design-system page can show it inline. */
/**
 * The reading controls. Whole in the sheet and on the design page; the
 * Settings page shows them in two parts, how the page looks and what it
 * shows (Rob, 2026-12-15: a page with a left nav, not one long scroll).
 */
type Part = "look" | "text" | "narration";
export function ReadingSettingsControls({ part }: { part?: Part } = {}) {
  const show = (p: Part) => !part || part === p;
  const s = useReadingSettings();
  const theme = useThemePreference();
  const bible = useTranslation();
  const marks = useMarks();
  const hardNotes = useHardNotes();
  const followAlong = useFollowAlong();
  const captions = useCaptions();
  const pictureTalk = usePictureTalk();
  const asides = useAsides();
  const hideNudity = useHideNudity();
  const keepOn = useKeepScreenOn();
  const set = updateSettings;
  return (
    <div className="divide-y divide-rule/60">
      {show("look") && (
        <ChoiceRow<ThemePreference>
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
      )}
      {show("look") && (
        <Switch
          label="High contrast"
          checked={s.contrast}
          onChange={(contrast) => set({ contrast })}
        />
      )}
      {/* moved here from the My Journey menu with Glossary words (Rob,
          2026-12-08) */}
      {show("text") && (
        <ChoiceRow<BibleTranslation>
          label="Bible text"
          hint="The Berean Standard Bible, or the King James Version of 1611."
          value={bible}
          onChange={applyTranslation}
          options={[
            { value: "BSB", label: "BSB" },
            { value: "KJV", label: "KJV" },
          ]}
        />
      )}
      {show("look") && (
        <ChoiceRow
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
              style: {
                fontFamily: "var(--font-legible), system-ui, sans-serif",
              },
            },
          ]}
        />
      )}
      {show("look") && (
        <SizeControl size={s.size} onChange={(size) => set({ size })} />
      )}
      {show("look") && (
        <ChoiceRow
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
      )}
      {show("look") && (
        <ChoiceRow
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
      )}
      {show("look") && (
        <ChoiceRow
          label="Alignment"
          value={s.align}
          valueLabel={s.align === "left" ? "Left" : "Justified"}
          onChange={(align) => set({ align })}
          options={[
            { value: "left", label: "Left" },
            { value: "justify", label: "Justified" },
          ]}
        />
      )}
      {show("text") && (
        <ChoiceRow
          label="Dialogue"
          hint={`How what people say is set. ${speechLegend()}`}
          value={s.dialogue}
          valueLabel={cap(s.dialogue)}
          onChange={(dialogue) => set({ dialogue })}
          options={[
            { value: "normal", label: "Normal" },
            { value: "bold", label: "Bold" },
            { value: "italic", label: "Italic" },
          ]}
        />
      )}
      {show("text") && (
        <ChoiceRow<Marks>
          label="Glossary words"
          hint="How people, places and old words with a card are marked: not at all, underlined, or underlined with a small icon for what each is."
          value={marks}
          onChange={setMarks}
          options={[
            { value: "none", label: "None" },
            { value: "underline", label: "Underline" },
            { value: "icons", label: "+ Icons" },
          ]}
        />
      )}
      {/* MVP goal 13 (Rob, 2026-12-09): on by default */}
      {show("text") && (
        <Switch
          label="Notes on hard chapters"
          hint="A line above chapters that tell of war, abuse or grief, saying what happens and why the Bible tells it. When the Bible is read aloud, autoplay waits at these chapters."
          checked={hardNotes}
          onChange={setHardNotes}
        />
      )}
      {/* what a narrated Path stop includes (narration-options, Rob,
          2026-12-22); path-narration-follow-along: also in a stop's sound
          menu. Each on by default. */}
      {show("narration") && (
        <>
          <Switch
            label="Follow along"
            hint="The part being read is marked and kept in view."
            checked={followAlong}
            onChange={setFollowAlong}
          />
          <Switch
            label="Captions"
            hint="The narrator’s own words, over the slide while they are said."
            checked={captions}
            onChange={setCaptions}
          />
          <Switch
            label="Pictures described"
            hint="The narrator tells who made a picture and how it bears on the story, and the picture fills the screen while they do."
            checked={pictureTalk}
            onChange={setPictureTalk}
          />
          <Switch
            label="Asides"
            hint="The world around the story, and the spotlight, read aloud."
            checked={asides}
            onChange={setAsides}
          />
          <ReadQuestionsSwitch />
          <Switch
            label="Keep the screen on while listening"
            hint="The screen does not dim or lock while a step or chapter is read aloud, or the Atlas plays in watch mode."
            checked={keepOn}
            onChange={setKeepScreenOn}
          />
          <Switch
            label="Hide artworks with nudity"
            hint="Historical art that shows the body is swapped for a version that does not."
            checked={hideNudity}
            onChange={setHideNudity}
          />
        </>
      )}
      {show("look") && (
        <Switch
          label="Drop caps"
          checked={s.dropcaps}
          onChange={(dropcaps) => set({ dropcaps })}
        />
      )}
      {show("text") && (
        <ChoiceRow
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
      )}
      {show("text") && (
        <ChoiceRow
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
      )}
    </div>
  );
}

export function resetAll() {
  resetSettings();
  applyPreference("system");
  applyTranslation("BSB");
  setMarks(DEFAULT_PREFS.marks);
  setHardNotes(DEFAULT_PREFS.hardNotes);
  setFollowAlong(DEFAULT_PREFS.followAlong);
  setCaptions(DEFAULT_PREFS.captions);
  setPictureTalk(DEFAULT_PREFS.pictureTalk);
  setKeepScreenOn(DEFAULT_PREFS.keepScreenOn);
  setAsides(DEFAULT_PREFS.asides);
  setReadQuestions(DEFAULT_PREFS.readQuestions);
}

/** Live sample in the current settings, so changes are visible even when the sheet covers the page. */
export function Preview() {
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

/** The reading settings panel, in the shared SettingsSheet frame. */
export function ReadingSettingsSheet({
  ref,
  onClose,
  onBack,
}: {
  ref: Ref<HTMLDialogElement>;
  onClose?: () => void;
  /** Back to the menu that opened it, when there is one. */
  onBack?: () => void;
}) {
  return (
    <SettingsSheet
      ref={ref}
      onClose={onClose}
      onBack={onBack}
      title="Reading settings"
      onReset={resetAll}
      top={<Preview />}
    >
      <ReadingSettingsControls />
    </SettingsSheet>
  );
}

/**
 * The frame every settings drill-down shares (reading, art; Rob,
 * 2026-12-08: "align the styles across all the drill downs"): a native modal
 * <dialog> with a title, an optional Reset, a close button and an optional
 * fixed strip (the reading preview) above the scrolling controls. Focus is
 * trapped and returned, Escape closes, the page behind is inert. The
 * backdrop is transparent on desktop so changes show on the page behind.
 * Opened with showReadingSheet.
 */
export function SettingsSheet({
  ref,
  onClose,
  title,
  onBack,
  onReset,
  top,
  children,
}: {
  ref: Ref<HTMLDialogElement>;
  onClose?: () => void;
  title: string;
  /** A "Menu" back link at the top, to the menu that opened it. */
  onBack?: () => void;
  onReset?: () => void;
  top?: ReactNode;
  children: ReactNode;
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
        SHEET,
        "font-ui text-sm",
        "sm:inset-auto sm:top-(--aa-top) sm:left-(--aa-left) sm:max-h-[calc(100dvh-var(--aa-top)-1rem)] sm:w-[26rem] sm:max-w-[calc(100vw-1rem)] sm:rounded-2xl sm:backdrop:bg-transparent",
      )}
    >
      <div className="shrink-0 space-y-2 border-b border-rule px-4 pt-2 pb-3">
        {onBack && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.closest("dialog")?.close();
              onBack();
            }}
            className="-ml-2 inline-flex min-h-9 items-center gap-1 rounded-lg pr-2 pl-1 text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            <ChevronLeft aria-hidden className="size-4" />
            Menu
          </button>
        )}
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="text-base font-medium">
            {title}
          </h2>
          <div className="flex items-center gap-1">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex min-h-11 items-center rounded-lg px-2 text-ink-muted link-underline hover:text-ink"
              >
                Reset
              </button>
            )}
            <CloseButton
              label={`Close ${title.toLowerCase()}`}
              onClick={(e) => e.currentTarget.closest("dialog")?.close()}
              size="md"
            />
          </div>
        </div>
        {top}
      </div>
      <div className="overflow-y-auto overscroll-contain px-4 py-1">
        {children}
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
