"use client";
/**
 * A calm welcome at the top of the home page on a first visit: guided path or
 * free exploring, and how familiar the reader is with the Bible. Inline, never
 * a modal; closing it is as good as answering. Either choice can be changed any
 * time on My Journey, and neither locks anything.
 */
import { useRouter } from "next/navigation";
import { useId } from "react";
import { X } from "lucide-react";
import {
  FAMILIARITY,
  choosePrefs,
  dismissFirstVisit,
  hasAnswered,
  setAiArt,
  setHideNudity,
  type AiArt,
  usePrefs,
  type Familiarity,
  type Mode,
} from "@/lib/prefs";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

export const FAMILIARITY_LABEL: Record<Familiarity, string> = {
  new: "New to it",
  basics: "I know the basics",
  well: "I know it well",
};

export const MODE_LABEL: Record<Mode, string> = {
  path: "Guided path",
  explore: "Exploring",
};

const OPTION =
  "flex min-h-11 cursor-pointer flex-col items-start gap-1 rounded-md border border-rule-strong bg-surface px-(--space-4) py-(--space-3) text-left transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none";

export function FirstVisit() {
  const prefs = usePrefs();
  const router = useRouter();
  const headingId = useId();
  const familiarityId = useId();
  if (!prefs || hasAnswered(prefs)) return null;

  const go = (mode: Mode) => {
    choosePrefs({ mode });
    if (mode === "path") router.push("/path");
  };

  return (
    <section aria-labelledby={headingId} className={cn(CARD, "relative")}>
      <button
        type="button"
        onClick={() => dismissFirstVisit()}
        aria-label="Close"
        className="absolute top-(--space-2) right-(--space-2) grid size-11 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <X aria-hidden className="size-5" />
      </button>
      <p className="type-ui-overline text-ink-muted">Welcome</p>
      <h2 id={headingId} className="mt-(--space-1) pr-12 type-headline-s">
        How would you like to begin?
      </h2>

      <fieldset className="mt-(--space-4)">
        <legend id={familiarityId} className="type-ui-label">
          How familiar are you with the Bible?
        </legend>
        <div className="mt-(--space-2) flex flex-wrap gap-(--space-2)">
          {FAMILIARITY.map((f) => (
            <label
              key={f}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border border-rule-strong px-(--space-4) type-ui-label has-checked:border-ink has-checked:bg-ink/5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
            >
              <input
                type="radio"
                name="familiarity"
                value={f}
                checked={prefs.familiarity === f}
                onChange={() => choosePrefs({ familiarity: f })}
                className="accent-ink"
              />
              {FAMILIARITY_LABEL[f]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-(--space-5) grid gap-(--space-3) sm:grid-cols-2">
        <button type="button" onClick={() => go("path")} className={OPTION}>
          <span className="type-ui-label text-ink">
            Guide me through the Bible
          </span>
          <span className="type-ui-caption text-ink-muted">
            Short steps in story order, from Creation on.
          </span>
        </button>
        <button type="button" onClick={() => go("explore")} className={OPTION}>
          <span className="type-ui-label text-ink">Let me explore</span>
          <span className="type-ui-caption text-ink-muted">
            Open any book or idea, in any order.
          </span>
        </button>
      </div>
      <p className="mt-(--space-4) type-ui-caption text-ink-muted">
        You can change this any time on My Journey. Nothing is locked either
        way, and it stays in this browser.
      </p>
    </section>
  );
}

/** The small settings row on My Journey: change either choice any time. */
export function PrefsRow() {
  const prefs = usePrefs();
  const nudityNote = useId();
  if (!prefs) return null;
  const group = (
    legend: string,
    name: string,
    options: Array<[string, string]>,
    value: string | null,
    onPick: (v: string) => void,
  ) => (
    <fieldset className="flex flex-wrap items-center gap-x-(--space-3) gap-y-(--space-2)">
      <legend className="float-left mr-(--space-2) type-ui-caption text-ink-muted">
        {legend}
      </legend>
      {options.map(([v, label]) => (
        <label
          key={v}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-pill border border-rule px-3 type-ui-caption text-ink has-checked:border-ink has-checked:bg-ink/5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
        >
          <input
            type="radio"
            name={name}
            value={v}
            checked={value === v}
            onChange={() => onPick(v)}
            className="accent-ink"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
  return (
    <div
      role="group"
      aria-label="How you read"
      className="mt-(--space-4) flex flex-wrap gap-x-(--space-6) gap-y-(--space-3)"
    >
      {group(
        "How you read",
        "mode",
        Object.entries(MODE_LABEL),
        prefs.mode,
        (v) => choosePrefs({ mode: v as Mode }),
      )}
      {group(
        "The Bible and you",
        "familiarity",
        Object.entries(FAMILIARITY_LABEL),
        prefs.familiarity,
        (v) => choosePrefs({ familiarity: v as Familiarity }),
      )}
      {group(
        "Pictures",
        "ai-art",
        [
          ["all", "All art"],
          ["sketches", "AI sketches only"],
          ["off", "No AI art"],
        ],
        prefs.aiArt,
        (v) => setAiArt(v as AiArt),
      )}
      {/* Rob, 2026-12-08: historical art shows as it is unless the reader
          turns this on; each tagged artwork then shows its swap (art-swap.tsx). */}
      <div className="flex flex-col gap-1">
        <label className="inline-flex min-h-9 w-fit cursor-pointer items-center gap-1.5 rounded-pill border border-rule px-3 type-ui-caption text-ink has-checked:border-ink has-checked:bg-ink/5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
          <input
            type="checkbox"
            role="switch"
            checked={prefs.hideNudity}
            onChange={(e) => setHideNudity(e.target.checked)}
            aria-describedby={nudityNote}
            className="accent-ink"
          />
          Hide artworks with nudity
        </label>
        <p id={nudityNote} className="type-ui-caption text-ink-muted">
          Shows another picture in place of paintings and statues with nudity.
        </p>
      </div>
    </div>
  );
}
