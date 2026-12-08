"use client";
import Link from "next/link";
import { MonitorSmartphone, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
} from "react";
import { Button } from "@/components/myrtle/button";
import { Bookmark } from "@/components/myrtle/bookmark";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import {
  useJourney,
  useProgress,
  type JourneyData,
} from "@/lib/progress/hooks";
import { markSeen, progressIsSaved, setMode } from "@/lib/progress/store";
import { READER_MODES } from "@/lib/progress/model";
import { readerMode } from "@/lib/progress/rules";
import { NAME_MAX, setName, useReaderName } from "@/lib/prefs";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { nextMoment, type Moment } from "./moments";

/**
 * A short, quiet note when the reader reaches a new station, collects a card,
 * passes a milestone review or earns an award (wording in moments.ts).
 * Not a dialog: it sits at the bottom of the screen, is announced politely,
 * never takes focus and leaves on its own after TOAST_MS, a bar along its top
 * running down the time; hovering it or focusing inside it pauses the bar
 * (Rob, 2026-12-08: "all of them should be timed with pause if the user
 * hovers over them ... animate pop in and out move + fade just like the
 * speech bubble in listening mode", read-along.tsx). The station's portrait turns
 * from monochrome to color (instantly under reduced motion). Several at once
 * are shown one after another; a jump past several stations shows only the
 * furthest. After the first award, once, it asks Explorer or Scholar and
 * what to call the reader (ChoiceCard); the name then greets them on awards.
 */
export function Celebrations({ data }: { data: JourneyData }) {
  const j = useJourney(data);
  const name = useReaderName();
  const moment = j
    ? nextMoment(j, j.progress.seen, data, { saved: progressIsSaved(), name })
    : null;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 sm:justify-end sm:p-6"
    >
      {moment?.choice ? (
        <ChoiceCard key={moment.keys.join()} moment={moment} />
      ) : moment ? (
        <MomentCard key={moment.keys.join()} moment={moment} />
      ) : null}
    </div>
  );
}

function MomentCard({ moment }: { moment: Moment }) {
  const t = useToast(moment.keys);
  const dismiss = () => markSeen(moment.keys);

  return (
    <section
      aria-label={moment.overline}
      {...t.hold}
      className={cn(
        CARD,
        "pointer-events-auto relative flex w-full max-w-sm items-center gap-4 overflow-hidden pr-12 shadow-lift",
        TOAST_MOTION,
        t.shown ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0",
      )}
    >
      <ToastTimer paused={t.paused} onDone={t.leave} />
      <span className="flex w-16 shrink-0 justify-center">
        {moment.icon === "device" ? (
          <span className="flex size-16 items-center justify-center rounded-full border border-rule text-ink-muted">
            <MonitorSmartphone
              aria-hidden
              className="size-7"
              strokeWidth={1.5}
            />
          </span>
        ) : moment.bookmark ? (
          <Bookmark size="toast" label="" earned art={moment.bookmark.art} />
        ) : moment.portrait ? (
          <Portrait
            id={moment.portrait}
            size={64}
            variant="medallion"
            locked={!t.shown}
            alt=""
          />
        ) : (
          <PortraitPlaceholder size={64} variant="medallion" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block type-ui-overline text-ink-muted">
          {moment.overline}
        </span>
        <span className="mt-0.5 block font-reading text-xl leading-tight">
          {moment.title}
        </span>
        <span className="mt-1 block font-ui text-sm text-ink-muted">
          {moment.greeting ? `${moment.greeting} ` : ""}
          {moment.text}
        </span>
        <Link
          href={moment.href}
          onClick={dismiss}
          className="mt-2 inline-block font-ui text-sm underline underline-offset-4"
        >
          {moment.linkLabel ?? "See your journey"}
        </Link>
      </span>
      <button
        type="button"
        onClick={t.leave}
        aria-label="Dismiss"
        className="absolute top-2 right-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
      >
        <X aria-hidden className="size-4" />
      </button>
    </section>
  );
}

/** How long a toast stays, unpaused (a common toast length). */
const TOAST_MS = 6000;
/** The speaker bubble's move and fade (read-along.tsx), in and out. */
const TOAST_MOTION =
  "transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none";
const OUT_MS = 200;

/**
 * Shared by both cards: rise and fade in; leave (fade and sink, then marked
 * seen) when the timer runs out, on Dismiss or on Escape. Pointer over the
 * card or focus inside it pauses the timer.
 */
function useToast(keys: string[]) {
  const [shown, setShown] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const leaving = useRef(false);
  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    setShown(false);
    setTimeout(() => markSeen(keys), OUT_MS);
  }, [keys]);
  useEffect(() => {
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setShown(true)),
    );
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") leave();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [leave]);
  return {
    shown,
    paused: hover || focus || !shown,
    leave,
    hold: {
      onPointerEnter: () => setHover(true),
      onPointerLeave: () => setHover(false),
      onFocus: () => setFocus(true),
      onBlur: (e: FocusEvent<HTMLElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null))
          setFocus(false);
      },
    },
  };
}

/** The time left, a thin bar along the card's top running down to nothing. */
function ToastTimer({
  paused,
  onDone,
}: {
  paused: boolean;
  onDone: () => void;
}) {
  return (
    <span
      aria-hidden
      onAnimationEnd={onDone}
      style={{ "--toast-ms": `${TOAST_MS}ms` } as CSSProperties}
      data-paused={paused || undefined}
      className="toast-timer absolute inset-x-0 top-0 h-0.5 bg-ink-muted/60"
    />
  );
}

/**
 * The one-time question after the first award (Rob, 2026-12-07): Explorer or
 * Scholar, which applies as soon as it is tapped, and an optional name, kept
 * only on this device. Closing it without a name is fine; both can be changed
 * later in the My Journey menu.
 */
function ChoiceCard({ moment }: { moment: Moment }) {
  const t = useToast(moment.keys);
  const j = useJourneyMode();
  const saved = useReaderName();
  const [name, setDraft] = useState(saved ?? "");
  const nameId = useId();
  const hintId = useId();
  const done = () => {
    setName(name);
    t.leave();
  };

  return (
    <section
      aria-label={moment.overline}
      {...t.hold}
      className={cn(
        CARD,
        "pointer-events-auto relative w-full max-w-sm overflow-hidden pr-12 font-ui shadow-lift",
        TOAST_MOTION,
        t.shown ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0",
      )}
    >
      <ToastTimer paused={t.paused} onDone={t.leave} />
      <span className="block type-ui-overline text-ink-muted">
        {moment.overline}
      </span>
      <h2 className="mt-0.5 font-reading text-xl leading-tight">
        {moment.title}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">{moment.text}</p>
      <div
        role="radiogroup"
        aria-label="Mode"
        className="mt-3 inline-flex rounded-pill border border-rule bg-surface-raised p-0.5"
      >
        {READER_MODES.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={j === m}
            onClick={() => setMode(m)}
            className={cn(
              "inline-flex min-h-11 items-center rounded-pill px-4 text-sm capitalize transition-colors focus-visible:outline-2 focus-visible:outline-focus",
              j === m
                ? "bg-surface-sunken text-ink"
                : "text-ink-muted hover:text-ink",
            )}
          >
            {m}
          </button>
        ))}
      </div>
      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          done();
        }}
      >
        <label htmlFor={nameId} className="block text-sm text-ink">
          What should we call you?{" "}
          <span className="text-ink-muted">(optional)</span>
        </label>
        <input
          id={nameId}
          type="text"
          value={name}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={NAME_MAX}
          autoComplete="given-name"
          aria-describedby={hintId}
          className="mt-1 h-11 w-full rounded-lg border border-rule-strong bg-surface px-3 text-base text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-focus"
        />
        <p id={hintId} className="mt-1 text-xs text-ink-muted">
          A first name or nickname. It stays on this device.
        </p>
        <Button type="submit" className="mt-3">
          Done
        </Button>
      </form>
      <button
        type="button"
        onClick={t.leave}
        aria-label="Dismiss"
        className="absolute top-2 right-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
      >
        <X aria-hidden className="size-4" />
      </button>
    </section>
  );
}

/** The reader's current mode (Explorer until progress loads). */
function useJourneyMode() {
  const progress = useProgress();
  return progress ? readerMode(progress) : "explorer";
}
