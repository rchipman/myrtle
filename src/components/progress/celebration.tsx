"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award, MonitorSmartphone, UserRound, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/myrtle/button";
import { BookAward } from "@/components/myrtle/book-stamp";
import { Portrait } from "@/components/myrtle/portrait";
import { Flower } from "@/components/myrtle/brand";
import { Medallion } from "@/components/myrtle/theme-medallion";
import { EraSketch } from "@/components/myrtle/era-sketch";
import { usePath, usePathProgress } from "@/components/path/path-context";
import { ERAS, type EraId } from "@/lib/story";
import {
  useJourney,
  useJourneyData,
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
import { AwardLift, nextLift } from "./award-lifts";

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
export function Celebrations({ data: given }: { data?: JourneyData }) {
  const data = useJourneyData(given);
  const j = useJourney(data);
  const name = useReaderName();
  const moment =
    j && data
      ? nextMoment(j, j.progress.seen, data, {
          saved: progressIsSaved(),
          name,
        })
      : null;
  const era = useHereEra(data?.bookEras);
  // the big celebrations come first, one at a time, where they are earned
  const lift = j && data ? nextLift(j, data, j.progress.seen) : null;
  if (lift && j && data)
    return <AwardLift key={lift.keys.join()} lift={lift} j={j} data={data} />;
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 sm:justify-end sm:p-6"
    >
      {moment?.choice ? (
        <ChoiceCard key={moment.keys.join()} moment={moment} era={era} />
      ) : moment ? (
        <MomentCard key={moment.keys.join()} moment={moment} era={era} />
      ) : null}
    </div>
  );
}

/**
 * The era of the page the reader is on, for the sketch behind an award (Rob,
 * 2026-12-08: "pick the era based on where the achievement was earned"): an
 * era front door, a book (its story place), a Path session; anywhere else,
 * the reader's place on the Path, as the story ribbon shows it.
 */
function useHereEra(bookEras: Record<string, string> = {}): EraId {
  const pathname = usePathname() ?? "";
  const path = usePath();
  const progress = usePathProgress();
  const isEra = (e?: string): e is EraId => ERAS.some((x) => x.id === e);
  const [, a, b, c] = pathname.split("/");
  const fromPage =
    a === "eras"
      ? b
      : a === "read" || a === "bible"
        ? bookEras[b]
        : a === "atlas" && b === "book"
          ? bookEras[c]
          : a === "path"
            ? path?.sessions.find((s) => String(s.id) === b)?.era
            : undefined;
  if (isEra(fromPage)) return fromPage;
  const sessions = path?.sessions ?? [];
  const at = progress?.current
    ? sessions[progress.current.n - 1]
    : progress?.finished
      ? sessions.at(-1)
      : sessions[0];
  return isEra(at?.era) ? at.era : ERAS[0].id;
}

/**
 * One award toast on its own, for the design page: the same card, rise,
 * timer and fade, but finishing calls `onGone` instead of marking anything
 * seen, so it can be fired again and again.
 */
export function ToastPreview({
  moment,
  era,
  onGone,
}: {
  moment: Moment;
  era: EraId;
  onGone: () => void;
}) {
  return moment.choice ? (
    <ChoiceCard moment={moment} era={era} onGone={onGone} />
  ) : (
    <MomentCard moment={moment} era={era} onGone={onGone} />
  );
}

function MomentCard({
  moment,
  era: here,
  onGone,
}: {
  moment: Moment;
  era: EraId;
  onGone?: () => void;
}) {
  const t = useToast(moment.keys, onGone);
  // the era where it was earned, kept if the reader moves on while it shows
  const [era] = useState(here);
  const dismiss = () => (onGone ? onGone() : markSeen(moment.keys));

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
      <EraSketch
        era={era}
        className="h-36 opacity-50 mask-b-from-30% dark:opacity-35"
      />
      <ToastTimer paused={t.paused} onDone={t.leave} />
      <span className="relative flex w-16 shrink-0 justify-center">
        {moment.icon === "device" ? (
          <Medallion icon={MonitorSmartphone} size={64} />
        ) : moment.bookmark ? (
          <BookAward
            book={moment.bookmark.book}
            label={moment.bookmark.label}
            tier={moment.bookmark.tier}
            earned
            size={64}
          />
        ) : moment.portrait ? (
          <MasterySeal shown={t.shown}>
            <Portrait
              id={moment.portrait}
              size={64}
              variant="medallion"
              locked={!t.shown}
              alt=""
            />
          </MasterySeal>
        ) : (
          <MasterySeal shown={t.shown}>
            <Medallion icon={Award} size={64} className="border-0" />
          </MasterySeal>
        )}
      </span>
      <span className="relative min-w-0">
        <span className="block type-kicker text-ink">{moment.overline}</span>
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

/**
 * A note in the award toasts' style, placed by the caller: the same card,
 * rise, timer and fade, an icon medallion, a line, and things to do. Plain
 * when nothing is earned (Rob, 2026-12-08: "no award, just acknowledgement
 * that the chapter was re-read ... put the review option in that popup");
 * with `earned`, a chapter award in the full award look, gilt seal and the
 * era's sketch behind (Rob, 2026-12-10: "the pop up you get when you finish
 * reading the chapter doesnt use the new award toast style").
 */
export function NoteToast({
  icon,
  overline,
  title,
  text,
  action,
  actions = action ? [action] : [],
  earned,
  children,
  onGone,
}: {
  icon: typeof Award;
  overline: ReactNode;
  title: string;
  text?: ReactNode;
  action?: { label: string; onClick: () => void };
  actions?: { label: string; onClick: () => void }[];
  /** An award just earned: the gilt seal and the era sketch. */
  earned?: boolean;
  /** More below the line, such as a key idea's card to collect. */
  children?: ReactNode;
  onGone: () => void;
}) {
  const t = useToast([], onGone);
  const data = useJourneyData();
  const here = useHereEra(data?.bookEras);
  const [era] = useState(here);
  return (
    <section
      aria-label={typeof overline === "string" ? overline : title}
      {...t.hold}
      className={cn(
        CARD,
        "pointer-events-auto relative w-full max-w-sm overflow-hidden pr-12 shadow-lift",
        TOAST_MOTION,
        t.shown ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0",
      )}
    >
      {earned && (
        <EraSketch
          era={era}
          className="h-36 opacity-50 mask-b-from-30% dark:opacity-35"
        />
      )}
      <ToastTimer paused={t.paused} onDone={t.leave} />
      <div className="relative flex items-center gap-4">
        {earned ? (
          <span className="flex w-16 shrink-0 justify-center">
            <MasterySeal shown={t.shown}>
              <Medallion icon={icon} size={64} className="border-0" />
            </MasterySeal>
          </span>
        ) : (
          <Medallion icon={icon} size={48} className="shrink-0" />
        )}
        <span className="min-w-0">
          <span className="block type-kicker text-ink">{overline}</span>
          <span
            className={cn(
              "mt-0.5 block font-reading leading-tight",
              earned ? "text-xl" : "text-lg",
            )}
          >
            {title}
          </span>
          {text && (
            <span className="mt-1 block font-ui text-sm text-ink-muted">
              {text}
            </span>
          )}
          {actions.length > 0 && (
            <span className="mt-1.5 flex flex-wrap gap-x-4">
              {actions.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => {
                    a.onClick();
                    t.leave();
                  }}
                  className="inline-block min-h-6 cursor-pointer font-ui text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-focus"
                >
                  {a.label}
                </button>
              ))}
            </span>
          )}
        </span>
      </div>
      {children && (
        <div className="relative mt-3 border-t border-rule pt-3 font-ui">
          {children}
        </div>
      )}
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
/**
 * An earned medallion (Rob, 2026-12-08): the gold border, with the myrtle
 * flower set on top of it for mastery. The flower blooms in just after the
 * card rises.
 */
function MasterySeal({
  shown,
  children,
}: {
  shown: boolean;
  children: ReactNode;
}) {
  return (
    // burnished: a band of gilt turning light and dark around the circle,
    // like polished metal catching the light from the top left
    <span className="relative grid place-items-center rounded-full bg-[conic-gradient(from_210deg,color-mix(in_oklab,var(--gilt)_85%,black),var(--gilt)_25%,color-mix(in_oklab,var(--gilt)_78%,white)_45%,var(--gilt)_65%,color-mix(in_oklab,var(--gilt)_85%,black))] p-[2.5px] leading-none shadow-raised">
      {children}
      <svg
        aria-hidden
        viewBox="-27 -27 54 54"
        className={cn(
          "absolute -top-3 left-1/2 size-7 -translate-x-1/2 transition-[scale,rotate] delay-300 duration-500 ease-out motion-reduce:transition-none",
          shown ? "scale-100 rotate-0" : "scale-0 -rotate-45",
        )}
      >
        <circle r={25} fill="var(--surface-raised)" />
        <Flower />
      </svg>
    </span>
  );
}

function useToast(keys: string[], onGone?: () => void) {
  const [shown, setShown] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const leaving = useRef(false);
  const leave = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    setShown(false);
    setTimeout(() => (onGone ? onGone() : markSeen(keys)), OUT_MS);
  }, [keys, onGone]);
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
function ChoiceCard({
  moment,
  era: here,
  onGone,
}: {
  moment: Moment;
  era: EraId;
  onGone?: () => void;
}) {
  const t = useToast(moment.keys, onGone);
  const [era] = useState(here);
  const stored = useJourneyMode();
  // a preview picks on the card alone, never in the reader's settings
  const [tried, setTried] = useState<typeof stored | null>(null);
  const j = tried ?? stored;
  const saved = useReaderName();
  const [name, setDraft] = useState(saved ?? "");
  const nameId = useId();
  const hintId = useId();
  const done = () => {
    // a preview never stores the name
    if (!onGone) setName(name);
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
      <EraSketch
        era={era}
        className="h-36 opacity-50 mask-b-from-30% dark:opacity-35"
      />
      <ToastTimer paused={t.paused} onDone={t.leave} />
      <div className="relative flex items-center gap-4">
        <Medallion icon={UserRound} size={64} />
        <div className="min-w-0">
          <span className="block type-kicker text-ink">{moment.overline}</span>
          <h2 className="mt-0.5 font-reading text-xl leading-tight">
            {moment.title}
          </h2>
        </div>
      </div>
      <p className="relative mt-2 text-sm text-ink-muted">{moment.text}</p>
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
            onClick={() => (onGone ? setTried(m) : setMode(m))}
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
