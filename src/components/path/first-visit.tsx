"use client";
/**
 * A calm welcome on a first visit: guided path or free exploring. Rob, 2026-12-08: "a modal or an
 * achievement style popover? we don't want to be annoying". So it waits a few
 * seconds, then rises in the corner like an achievement: no backdrop, nothing
 * blocked, the page still scrolls and clicks. Escape or the X closes it, and
 * closing is as good as answering. It can be changed any time on My Journey,
 * and neither way locks anything. The "how well do you know the Bible"
 * question is gone until it changes something real (Rob, 2026-12-08); the
 * stored value is kept but nothing reads it.
 */
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import {
  choosePrefs,
  dismissFirstVisit,
  hasAnswered,
  setAiArt,
  setHideNudity,
  type AiArt,
  usePrefs,
  type Mode,
} from "@/lib/prefs";
import { EraSketch } from "@/components/myrtle/era-sketch";
import { cn } from "@/lib/cn";

export const MODE_LABEL: Record<Mode, string> = {
  path: "Guided path",
  explore: "Exploring",
};

/** How long a first visitor looks around before the welcome rises. */
const DELAY_MS = 3500;

/**
 * The sketch medallions, drawn on the server (the portrait manifest stays
 * out of the browser bundle) and handed in: the welcome's own, and one for
 * each way to begin.
 */
export type FirstVisitArt = {
  welcome: ReactNode;
  path: ReactNode;
  explore: ReactNode;
};

export function FirstVisit({ art }: { art: FirstVisitArt }) {
  const prefs = usePrefs();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const pending = !!prefs && !hasAnswered(prefs);

  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => setReady(true), DELAY_MS);
    return () => clearTimeout(t);
  }, [pending]);
  if (!pending || !ready) return null;
  return (
    <WelcomeCard
      art={art}
      onClose={() => dismissFirstVisit()}
      onChoose={(mode) => {
        choosePrefs({ mode });
        if (mode === "path") router.push("/path");
      }}
    />
  );
}

/** How long the card takes to sink and fade on its way out. */
const OUT_MS = 300;

/**
 * The card itself: rises on mount, and on a choice, the X or Escape sinks
 * and fades out before telling its owner. The design page fires it directly.
 */
export function WelcomeCard({
  art,
  onClose,
  onChoose,
}: {
  art: FirstVisitArt;
  onClose: () => void;
  onChoose: (mode: Mode) => void;
}) {
  const headingId = useId();
  const [shown, setShown] = useState(false);
  const leaving = useRef(false);
  const leave = useCallback((then: () => void) => {
    if (leaving.current) return;
    leaving.current = true;
    setShown(false);
    setTimeout(then, OUT_MS);
  }, []);
  useEffect(() => {
    const f = requestAnimationFrame(() =>
      requestAnimationFrame(() => setShown(true)),
    );
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave(onClose);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(f);
      window.removeEventListener("keydown", onKey);
    };
  }, [leave, onClose]);
  const go = (mode: Mode) => leave(() => onChoose(mode));

  return (
    // bottom-right, where awards rise (the Continue pill holds bottom-left);
    // a first visitor has no award to show in their first seconds
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 sm:justify-end sm:p-6">
      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby={headingId}
        className={cn(
          "pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl border border-rule bg-surface-raised font-ui text-sm text-ink shadow-lift transition-[opacity,translate] duration-300 ease-out motion-reduce:transition-none",
          shown ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
        )}
      >
        {/* an era sketch (the hill country) washed in behind the heading,
            fading out before the choices, with a warm gilt glow on top */}
        <EraSketch era="conquest-judges" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_3rem_3rem,color-mix(in_oklab,var(--gilt)_22%,transparent),transparent_70%)]"
        />
        <button
          type="button"
          onClick={() => leave(onClose)}
          aria-label="Close the welcome"
          className="absolute top-2 right-2 z-10 grid size-11 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
        >
          <X aria-hidden className="size-4" />
        </button>

        <div className="relative flex items-center gap-3 px-4 pt-4 pr-14">
          <span
            className={cn(
              "grid shrink-0 place-items-center rounded-full leading-none shadow-raised ring-2 ring-gilt transition-transform delay-150 duration-500 ease-out motion-reduce:transition-none",
              shown ? "scale-100 rotate-0" : "scale-75 -rotate-12",
            )}
          >
            {art.welcome}
          </span>
          <div className="min-w-0">
            <p className="type-ui-overline text-ink-muted">Welcome to Myrtle</p>
            <h2
              id={headingId}
              className="mt-0.5 font-reading text-xl leading-tight text-pretty"
            >
              How would you like to begin?
            </h2>
          </div>
        </div>

        <div className="relative mt-3 grid gap-2 px-3">
          <Choice
            art={art.path}
            title="Guide me through the Bible"
            text="Short steps in story order, from Creation on."
            onClick={() => go("path")}
          />
          <Choice
            art={art.explore}
            title="Let me explore"
            text="Open any book or idea, in any order."
            onClick={() => go("explore")}
          />
        </div>

        <p className="px-4 pt-3 pb-3.5 text-xs leading-snug text-pretty text-ink-muted">
          Change it any time on My Journey. Nothing is locked, and it stays in
          this browser.
        </p>
      </section>
    </div>
  );
}

function Choice({
  art,
  title,
  text,
  onClick,
}: {
  art: ReactNode;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl border border-rule bg-surface-raised/85 px-2.5 py-2 backdrop-blur-[2px] text-left transition-colors hover:border-gilt hover:bg-surface-sunken/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
    >
      <span
        aria-hidden
        className="grid shrink-0 place-items-center rounded-full leading-none transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
      >
        {art}
      </span>
      <span className="min-w-0">
        <span className="block font-medium text-ink">{title}</span>
        <span className="block text-xs text-ink-muted">{text}</span>
      </span>
    </button>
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
