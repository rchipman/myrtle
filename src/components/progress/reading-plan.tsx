"use client";

/**
 * Reading plans on My Journey (reading-plans-page, Rob's mock C): one panel
 * above the Cards row that is, in turn, the plans to choose from, the one
 * chosen being set up, today's reading, and a welcome back after days away;
 * a plan can be changed, paused and ended there too. Shown only where accounts are
 * open; signed out, a plan stays in this browser like the rest of a reader's
 * progress. The words and lengths are lib/progress/plan-words.ts's, the
 * sharing out lib/progress/plans.ts's.
 */
import { CalendarPlus, Check, ChevronRight, Route } from "lucide-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { PlanSizes } from "@/app/api/journey/plans/route";
import { Button, ButtonLink } from "@/components/myrtle/button";
import { bookSketchSrc, eraSketchSrc } from "@/components/myrtle/era-sketch";
import Image from "@/components/myrtle/media-image";
import { ProgressBar } from "@/components/myrtle/progress-bar";
import { Segmented } from "@/components/myrtle/segmented";
import {
  SkBlock,
  SkLine,
  SkPicture,
  SkPill,
  Skeleton,
} from "@/components/myrtle/skeleton";
import { HubMedallion } from "@/components/progress/hub-medallion";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { useSignInHere } from "@/lib/account/invite";
import { cn } from "@/lib/cn";
import { activeReview, REVIEW_CHANGE_EVENT } from "@/lib/dev/review-storage";
import { addDays, daysBetween, type Day } from "@/lib/progress/dates";
import { useFetchedJson, useFetchFailed } from "@/lib/progress/hooks";
import type { PlanRecord, ProgressState } from "@/lib/progress/model";
import type { PathInfo } from "@/lib/progress/path";
import { downloadCalendar, planCalendar } from "@/lib/progress/plan-calendar";
import {
  countLabel,
  dayWords,
  firstLength,
  goodStart,
  HEAVY_MINUTES,
  lastStart,
  laterLabel,
  moveLabel,
  nextName,
  minutesIn,
  openPart,
  partsLabel,
  perDay,
  PLAN_STARTS,
  planLengths,
  planName,
  planToday,
  readLabel,
  soFarLabel,
  spreadLabel,
  START_TITLE,
  startWhat,
  type PlanNames,
  type PlanStart,
  type PlanToday,
  type WelcomeBack,
} from "@/lib/progress/plan-words";
import {
  changeEnd,
  endFor,
  lastDay,
  planParts,
  plansByStart,
  resumePlan,
  runningPlan,
  type PlanCatalog,
  type PlanPart,
} from "@/lib/progress/plans";
import { changePlan, getProgress, startPlan } from "@/lib/progress/store";
import { PANEL_INSET, PANEL_RAISED, QUIET_LINK } from "@/lib/ui";
import type { EraId } from "@/lib/story";

const SIZES = "/api/journey/plans";
const PAD = "px-5 py-7 @2xl:p-10";
/** A field shaped like the pills beside it, 44px to tap. */
const FIELD =
  "min-h-11 max-w-full rounded-pill border border-rule-strong bg-surface-raised px-(--space-4) type-ui-label text-ink focus-visible:outline-2 focus-visible:outline-focus";

/* ---------- which moment ---------- */

/**
 * Whether reading plans show on this browser: where sign-in does, and in a
 * plan's review state (/tfl/state?preset=plan-choose), so they can be looked
 * at on the review copy, which has no accounts. The live site has no
 * /tfl/state, so no reader meets the second.
 */
export function usePlansHere(): boolean {
  const signInHere = useSignInHere();
  const reviewed = useSyncExternalStore(
    (on) => {
      window.addEventListener(REVIEW_CHANGE_EVENT, on);
      return () => window.removeEventListener(REVIEW_CHANGE_EVENT, on);
    },
    () => {
      try {
        return (
          activeReview(localStorage)?.presets.some((p) =>
            p.startsWith("plan-"),
          ) ?? false
        );
      } catch {
        return false; // storage blocked: reading it throws
      }
    },
    () => false,
  );
  return signInHere || reviewed;
}

/** What the address opens: a plan being set up, or the running one being changed. */
export type PlanOpen = PlanStart | "change";
const OPENS: readonly PlanOpen[] = [...PLAN_STARTS, "change"];

/**
 * The plan being set up (#plan-nt) or changed (#plan-change), from the
 * address, so the browser's Back goes to the panel as it was and a set-up has
 * a link of its own.
 */
export function usePlanOpen(): PlanOpen | null {
  return useSyncExternalStore(
    (on) => {
      window.addEventListener("hashchange", on);
      window.addEventListener("popstate", on);
      return () => {
        window.removeEventListener("hashchange", on);
        window.removeEventListener("popstate", on);
      };
    },
    () => OPENS.find((s) => location.hash === `#plan-${s}`) ?? null,
    () => null,
  );
}

/**
 * Back to the panel itself once a set-up or a change is kept: its address
 * goes, so a reload or a shared link opens My Journey as it is.
 */
function closePlanAddress() {
  history.replaceState(
    history.state,
    "",
    `${location.pathname}${location.search}`,
  );
  // replaceState tells nobody
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

/** The panel: today's reading while a plan runs, else choosing and setting up. */
export function ReadingPlan({
  progress,
  today,
  paths,
  ideaTitles,
  open,
  readsOn = false,
}: {
  progress: ProgressState;
  today: Day;
  /** The paths a reader can walk, as the hub has them. */
  paths: PathInfo[];
  ideaTitles?: Record<string, string>;
  /** What the address opens (usePlanOpen). */
  open: PlanOpen | null;
  /** The page has another way to read on, which leads while a plan is paused. */
  readsOn?: boolean;
}) {
  const sizes = useFetchedJson<PlanSizes>(SIZES);
  const [failed, retry] = useFetchFailed(SIZES);
  const catalog = useMemo<PlanCatalog | null>(
    () => sizes && { ...sizes, paths },
    [sizes, paths],
  );
  const names: PlanNames = { paths, ideas: ideaTitles };
  const plan = runningPlan(progress);
  const at = useMemo(
    () => plan && catalog && planToday(plan, progress, today, catalog),
    [plan, progress, today, catalog],
  );
  const reading = at && at.state !== "finished" ? at : null;
  // Read to its end: kept as finished, so what the content gains later never
  // brings it back, and My Journey's own buttons lead again.
  // Not while it names something only a newer build has.
  const over = at?.state === "finished" && at.whole ? plan!.id : null;
  useEffect(() => {
    if (over) changePlan(over, { closed: "finished" });
  }, [over]);
  const last = plansByStart(progress)[0];
  // Only a plan that is running can be changed.
  const setUp = open === "change" ? null : open;
  const changing =
    open === "change" && reading !== null && reading.state !== "paused";
  const moment = !reading
    ? (setUp ?? "choose")
    : changing
      ? "change"
      : reading.state === "back" || reading.state === "paused"
        ? reading.state
        : "today";
  const loading = !catalog && Boolean(plan || setUp);
  const box = useFocusOnMove(moment, loading, open !== null);

  return (
    <section
      ref={box}
      id="plan"
      aria-labelledby="plan-title"
      className={cn(PANEL_RAISED, "@container scroll-mt-6 overflow-hidden")}
    >
      {loading && failed ? (
        <PlanFailed retry={retry} />
      ) : loading ? (
        <PlanSkeleton moment={plan && open !== "change" ? "today" : "setup"} />
      ) : reading && changing ? (
        <Change
          key={plan!.id}
          at={reading}
          plan={plan!}
          today={today}
          catalog={catalog!}
          names={names}
        />
      ) : reading?.back ? (
        <Back
          at={reading}
          back={reading.back}
          plan={plan!}
          today={today}
          names={names}
        />
      ) : reading?.state === "paused" ? (
        <Paused
          at={reading}
          plan={plan!}
          today={today}
          names={names}
          leads={!readsOn}
        />
      ) : reading ? (
        <TodayPart
          key={plan!.id}
          at={reading}
          plan={plan!}
          today={today}
          catalog={catalog!}
          names={names}
        />
      ) : setUp && catalog ? (
        <SetUp key={setUp} start={setUp} catalog={catalog} today={today} />
      ) : (
        <Choose
          catalog={catalog}
          paths={paths}
          finished={
            over || last?.closed === "finished"
              ? planName(last.what, names)
              : null
          }
        />
      )}
    </section>
  );
}

/**
 * Moving from one moment to the next puts the reader at its heading; so does
 * arriving by a set-up's own link, once there is a heading to be at.
 */
function useFocusOnMove(moment: string, loading: boolean, linked: boolean) {
  const box = useRef<HTMLElement>(null);
  const was = useRef(linked ? null : moment);
  useEffect(() => {
    if (loading || was.current === moment) return;
    was.current = moment;
    box.current?.querySelector<HTMLElement>("#plan-title")?.focus();
  }, [moment, loading]);
  return box;
}

function Title({
  className = "type-headline-m",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <h2
      id="plan-title"
      tabIndex={-1}
      className={cn("scroll-mt-6 text-balance outline-none", className)}
    >
      {children}
    </h2>
  );
}

/** The panel's own shape while the minutes load: today's, or a set-up's. */
export function PlanSkeleton({ moment }: { moment: "today" | "setup" }) {
  if (moment === "today")
    return (
      <Skeleton
        label="your reading plan"
        className="flex flex-col @2xl:min-h-96 @2xl:flex-row-reverse"
      >
        <SkBlock className="min-h-44 shrink-0 rounded-none @2xl:w-96" />
        <div className={cn(PAD, "min-w-0 flex-1")}>
          <SkLine w="1/3" />
          <SkLine size="title" w="3/4" className="mt-2" />
          <SkLine w="2/3" className="mt-3" />
          <SkPill w="w-40" className="mt-5" />
          <SkLine w="full" className="mt-9" />
          <SkLine w="1/2" className="mt-3" />
          <SkLine w="1/2" className="@2xl:hidden" />
        </div>
      </Skeleton>
    );
  return (
    <Skeleton
      label="your reading plan"
      className="grid grid-cols-1 @2xl:grid-cols-[minmax(0,1fr)_21rem]"
    >
      <div className={PAD}>
        <SkLine w="1/4" className="min-h-11" />
        <SkLine size="title" w="2/3" className="mt-1" />
        <SkLine w="1/4" className="mt-8 @2xl:hidden" />
        <SkPill w="w-full" className="mt-1 @2xl:mt-10" />
        <SkLine w="1/2" className="min-h-11" />
        <SkPill w="w-full" className="mt-6" />
      </div>
      <div
        className={cn(
          PAD,
          "flex flex-col justify-center border-t border-rule bg-surface-sunken @2xl:border-t-0 @2xl:border-l",
        )}
      >
        <SkLine w="1/4" />
        <SkBlock className="h-18 w-1/3 rounded-md" />
        <SkLine w="3/4" className="mt-1" />
        <SkLine w="full" className="mt-3" />
        <SkLine w="1/3" />
        <SkPill w="w-full" className="mt-5" />
      </div>
    </Skeleton>
  );
}

/** The minutes couldn't be read, so there is no plan to show yet. */
export function PlanFailed({ retry }: { retry: () => void }) {
  return (
    <div className={cn(PAD, "font-ui")}>
      <Title>Your reading plan didn’t load</Title>
      <p className="mt-2">Check your connection, then try again.</p>
      <Button className="mt-5" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

/* ---------- 1. choose ---------- */

function Choose({
  catalog,
  paths,
  finished,
}: {
  catalog: PlanCatalog | null;
  paths: PathInfo[];
  /** The plan just read to its end, named. */
  finished: string | null;
}) {
  const sub: Record<PlanStart, string> = {
    bible: "In a year",
    paths: `${paths.length} paths; long ones run over`,
    nt: "In a month",
    ideas: catalog ? `All ${catalog.ideas.length} in a month` : "In a month",
    own: "A testament, a book, or any paths",
  };
  const minutes = (start: PlanStart) => {
    if (!catalog || start === "own") return null;
    const parts = planParts(startWhat(start, paths), catalog);
    return perDay(parts, planLengths(start, parts, paths)[0].days);
  };
  return (
    <>
      <div className={cn(PAD, "flex items-center gap-4")}>
        <HubMedallion sketch="road" icon={Route} large />
        <div className="min-w-0">
          <Title>Read to a plan</Title>
          <p className="mt-1 font-ui text-sm text-ink-muted">
            {finished
              ? `You have finished ${finished}. Choose another whenever you like.`
              : "A small part each day, at your pace."}
          </p>
        </div>
      </div>
      <ul className="divide-y divide-rule border-t border-rule">
        {PLAN_STARTS.map((start) => {
          const n = minutes(start);
          return (
            <li key={start}>
              {/* a plain link: the address holds the plan being set up */}
              <a
                href={`#plan-${start}`}
                className="grid min-h-20 grid-cols-[minmax(0,1fr)_auto_1.25rem] items-center gap-3 px-5 py-4 transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus @2xl:gap-6 @2xl:px-10"
              >
                <span className="min-w-0">
                  <span className="block font-reading text-xl leading-tight">
                    {START_TITLE[start]}
                  </span>
                  <span className="mt-0.5 block font-ui text-sm text-ink-muted">
                    {sub[start]}
                  </span>
                </span>
                {n === null ? (
                  <span />
                ) : (
                  <span className="text-right whitespace-nowrap">
                    <span className="block font-reading text-2xl leading-tight tabular-nums">
                      {n}
                    </span>
                    <span className="block font-ui text-xs text-ink-muted">
                      min a day
                    </span>
                  </span>
                )}
                <ChevronRight aria-hidden className="size-5 text-ink-muted" />
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/* ---------- 2. set up ---------- */

const MINUTES = [5, 10, 15, 20, 30].map((n) => ({
  value: n,
  label: String(n),
}));
const NUMBER = ["Zero", "One", "Two", "Three", "Four", "Five", "Six"];
/** "2 months" at the start of a sentence: "Two months". */
const spelled = (label: string) =>
  label.replace(/^\d+/, (n) => NUMBER[Number(n)] ?? n);

function SetUp({
  start,
  catalog,
  today,
}: {
  start: PlanStart;
  catalog: PlanCatalog;
  today: Day;
}) {
  const id = useId();
  const [own, setOwn] = useState<string[]>(["testament:nt"]);
  const what = start === "own" ? own : startWhat(start, catalog.paths);
  const whatKey = what.join(" ");
  const parts = useMemo(
    () => (whatKey ? planParts(whatKey.split(" "), catalog) : []),
    [whatKey, catalog],
  );
  const lengths = planLengths(start, parts, catalog.paths);
  // The reader's own choice, while what they read still offers it.
  const [picked, setPicked] = useState<number | null>(null);
  const length =
    lengths.find((l) => l.days === picked) ??
    firstLength(start, parts, lengths);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [day, setDay] = useState(today);
  const [problem, setProblem] = useState<"what" | "day" | null>(null);

  const from = goodStart(day, today) ? day : today;
  const end =
    minutes === null
      ? addDays(from, length.days - 1)
      : endFor(parts, from, minutes);
  const days = daysBetween(from, end) + 1;
  const each = parts.length > 0 ? perDay(parts, days) : null;
  const longer = lengths[lengths.indexOf(length) + 1];
  const heavy =
    each === null || each < HEAVY_MINUTES
      ? null
      : minutes !== null
        ? `That is a lot for most days. 15 minutes a day would finish on ${dayWords(endFor(parts, from, 15), today)}.`
        : longer
          ? `That is a lot for most days. ${spelled(longer.label)} would be about ${perDay(parts, longer.days)}.`
          : null;

  const begin = () => {
    if (parts.length === 0) return setProblem("what");
    if (!goodStart(day, today)) return setProblem("day");
    const made = startPlan({
      what,
      start: from,
      end,
      ...(minutes === null ? {} : { minutes }),
    });
    if (made) closePlanAddress();
  };

  return (
    <div className="grid grid-cols-1 @2xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className={PAD}>
        <a href="#plan" className={QUIET_LINK}>
          All plans
        </a>
        <Title className="mt-1 type-headline-m">{START_TITLE[start]}</Title>
        <div className="mt-6 divide-y divide-rule border-t border-rule font-ui text-sm">
          {start === "own" && (
            <OwnChoice
              catalog={catalog}
              onChange={(next) => {
                setOwn(next);
                setProblem(null);
              }}
            />
          )}
          <div className="py-3">
            <Line
              id={`${id}-long`}
              label={minutes === null ? "How long" : "Minutes a day"}
            >
              {minutes === null && lengths.length === 1 ? (
                <span>{length.label}</span>
              ) : minutes === null ? (
                <Segmented
                  size="lg"
                  labelledBy={`${id}-long`}
                  options={lengths.map((l) => ({
                    value: l.days,
                    label: l.label,
                  }))}
                  value={length.days}
                  onChange={setPicked}
                />
              ) : (
                <Segmented
                  size="lg"
                  labelledBy={`${id}-long`}
                  options={MINUTES}
                  value={minutes}
                  onChange={setMinutes}
                />
              )}
            </Line>
            <button
              type="button"
              className={QUIET_LINK}
              onClick={() => setMinutes(minutes === null ? 15 : null)}
            >
              {minutes === null
                ? "Set minutes a day instead"
                : "Set how long instead"}
            </button>
          </div>
          <div className="py-3">
            <Line id={`${id}-start`} label="Start">
              <input
                type="date"
                aria-labelledby={`${id}-start`}
                aria-describedby={
                  problem === "day" ? `${id}-problem` : undefined
                }
                aria-invalid={problem === "day" || undefined}
                min={today}
                max={lastStart(today)}
                value={day}
                onChange={(e) => {
                  setDay(e.target.value);
                  setProblem(null);
                }}
                className={FIELD}
              />
            </Line>
          </div>
        </div>
      </div>
      <div
        className={cn(
          PAD,
          "flex flex-col justify-center border-t border-rule bg-surface-sunken font-ui @2xl:border-t-0 @2xl:border-l",
        )}
      >
        <div aria-live="polite">
          {each === null ? (
            <p>Pick a path to see how long it takes.</p>
          ) : (
            <MinutesADay each={each} days={days} end={end} today={today} />
          )}
          {heavy && <p className="mt-3 text-sm text-ink-muted">{heavy}</p>}
        </div>
        <Button className="mt-5 w-full" onClick={begin}>
          Start plan
        </Button>
        {problem && (
          <p id={`${id}-problem`} role="alert" className="mt-3 text-sm">
            {problem === "what"
              ? "Pick at least one path to read."
              : `Pick a start day from today to ${dayWords(lastStart(today), today)}.`}
          </p>
        )}
      </div>
    </div>
  );
}

/** The plan as it now is, from today on, saved as a file for the reader's own calendar. */
function saveCalendar(
  id: string,
  time: string,
  today: Day,
  catalog: PlanCatalog,
  names: PlanNames,
) {
  const progress = getProgress();
  const plan = progress.plans.find((p) => p.id === id);
  const at = plan && planToday(plan, progress, today, catalog);
  if (!at) return;
  downloadCalendar(
    planCalendar({
      id,
      days: at.ahead,
      names,
      time,
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      site: location.origin,
      now: Date.now(),
    }),
  );
}

/**
 * Add to calendar, a quiet link so Read stands out alone: it asks what time
 * first (CalendarAsk), and has the focus back after.
 */
function CalendarLink({
  hidden,
  onClick,
}: {
  hidden: boolean;
  onClick: () => void;
}) {
  const id = useId();
  const was = useRef(hidden);
  useEffect(() => {
    if (was.current && !hidden) document.getElementById(id)?.focus();
    was.current = hidden;
  }, [hidden, id]);
  return (
    <button
      type="button"
      id={id}
      hidden={hidden}
      className={cn(QUIET_LINK, hidden && "hidden")}
      onClick={onClick}
    >
      <CalendarPlus
        aria-hidden
        className="size-4 shrink-0"
        strokeWidth={1.75}
      />
      Add to calendar
    </button>
  );
}

/** The time of day for the reminders, then the file. Nothing is made before Download. */
function CalendarAsk({
  button = "Download",
  onDownload,
  onClose,
  children,
}: {
  button?: string;
  /** Given the time, "07:00". */
  onDownload: (time: string) => void;
  onClose: () => void;
  /** What the file is, in a line. */
  children: ReactNode;
}) {
  const id = useId();
  const ask = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState("07:00");
  const [problem, setProblem] = useState(false);
  useEffect(() => ask.current?.focus(), []);
  return (
    <div
      ref={ask}
      tabIndex={-1}
      role="group"
      aria-labelledby={`${id}-n`}
      className={cn(PANEL_INSET, "p-4 font-ui text-sm outline-none")}
    >
      <p id={`${id}-n`} className="mb-2 text-base">
        Add to calendar
      </p>
      <Line id={`${id}-t`} label="Each day at">
        <input
          type="time"
          aria-labelledby={`${id}-t`}
          aria-describedby={problem ? `${id}-h ${id}-p` : `${id}-h`}
          aria-invalid={problem || undefined}
          value={time}
          onChange={(e) => {
            setTime(e.target.value);
            setProblem(false);
          }}
          className={FIELD}
        />
      </Line>
      <p id={`${id}-h`} className="mt-3 text-pretty text-ink-muted">
        {children}
      </p>
      {problem && (
        <p id={`${id}-p`} role="alert" className="mt-3">
          Pick a time for the reminder.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button onClick={() => (time ? onDownload(time) : setProblem(true))}>
          {button}
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Not now
        </Button>
      </div>
    </div>
  );
}

/** Said once the file is given: the reminders aren't in the calendar yet. */
const Downloaded = ({ shown }: { shown: boolean }) => (
  <p role="status" className={cn("text-sm", shown && "mt-3")}>
    {shown && "Downloaded. Open the file to add the reminders."}
  </p>
);

/** The set-up's big number: "About 15 minutes a day, to 25 February". */
function MinutesADay({
  each,
  days,
  end,
  today,
}: {
  each: number;
  days: number;
  end: Day;
  today: Day;
}) {
  return (
    <>
      <p className="text-sm text-ink-muted">About</p>
      <p className="font-reading text-7xl leading-none tabular-nums">{each}</p>
      <p className="mt-1">
        {each === 1 ? "minute" : "minutes"}
        {days === 1
          ? `, on ${dayWords(end, today)}`
          : ` a day, to ${dayWords(end, today)}`}
      </p>
    </>
  );
}

/** A label and its control, the control under it and to the right when both don't fit. */
function Line({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <span id={id}>{label}</span>
      <div className="ml-auto flex max-w-full">{children}</div>
    </div>
  );
}

type OwnKind = "testament" | "book" | "paths";

/** What a plan of the reader's own reads: a testament, a book, or paths in the order picked. */
function OwnChoice({
  catalog,
  onChange,
}: {
  catalog: PlanCatalog;
  onChange: (what: string[]) => void;
}) {
  const id = useId();
  const [kind, setKind] = useState<OwnKind>("testament");
  const [testament, setTestament] = useState<"ot" | "nt">("nt");
  const [book, setBook] = useState("genesis");
  const [picked, setPicked] = useState<string[]>([]);
  const tell = (
    now: Partial<{
      kind: OwnKind;
      testament: "ot" | "nt";
      book: string;
      picked: string[];
    }>,
  ) => {
    const all = { kind, testament, book, picked, ...now };
    onChange(
      all.kind === "testament"
        ? [`testament:${all.testament}`]
        : all.kind === "book"
          ? [`book:${all.book}`]
          : all.picked.map((p) => `path:${p}`),
    );
  };
  return (
    <>
      <div className="py-3">
        <Line id={`${id}-kind`} label="What to read">
          <Segmented
            size="lg"
            labelledBy={`${id}-kind`}
            options={[
              { value: "testament", label: "Testament" },
              { value: "book", label: "Book" },
              { value: "paths", label: "Paths" },
            ]}
            value={kind}
            onChange={(v) => {
              setKind(v);
              tell({ kind: v });
            }}
          />
        </Line>
      </div>
      <div className="py-3">
        {kind === "testament" && (
          <Line id={`${id}-t`} label="Testament">
            <Segmented
              size="lg"
              labelledBy={`${id}-t`}
              options={[
                { value: "ot", label: "Old" },
                { value: "nt", label: "New" },
              ]}
              value={testament}
              onChange={(v) => {
                setTestament(v);
                tell({ testament: v });
              }}
            />
          </Line>
        )}
        {kind === "book" && (
          <Line id={`${id}-b`} label="Book">
            <select
              aria-labelledby={`${id}-b`}
              value={book}
              onChange={(e) => {
                setBook(e.target.value);
                tell({ book: e.target.value });
              }}
              className={FIELD}
            >
              {BOOKS.map((b) => (
                <option key={b.osis} value={bookSlug(b)}>
                  {b.name}
                </option>
              ))}
            </select>
          </Line>
        )}
        {kind === "paths" && (
          <fieldset>
            <legend>
              Paths{" "}
              <span className="text-ink-muted">
                (read in the order you pick them)
              </span>
            </legend>
            <ul className="mt-2 max-h-72 overflow-y-auto rounded-md border border-rule px-4 py-1">
              {catalog.paths.map((p) => {
                const n = picked.indexOf(p.id);
                return (
                  <li key={p.id}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={n !== -1}
                        onChange={() => {
                          const next =
                            n === -1
                              ? [...picked, p.id]
                              : picked.filter((x) => x !== p.id);
                          setPicked(next);
                          tell({ picked: next });
                        }}
                        className="size-4 shrink-0 accent-ink"
                      />
                      <span className="min-w-0 flex-1">{p.title}</span>
                      {n !== -1 && picked.length > 1 && (
                        <span className="text-ink-muted tabular-nums">
                          {n + 1}
                        </span>
                      )}
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        )}
      </div>
    </>
  );
}

/* ---------- 3. today ---------- */

/** The sketch behind a part: its book's, or its step's era. */
function sketchOf(part: PlanPart | undefined, paths: readonly PathInfo[]) {
  if (!part) return null;
  if (part.kind !== "stop") return bookSketchSrc(part.book);
  const era = paths
    .find((p) => p.id === part.path)
    ?.sessions.find((s) => s.id === part.stop)?.era;
  return era ? eraSketchSrc(era as EraId) : null;
}

function TodayPart({
  at,
  plan,
  today,
  catalog,
  names,
}: {
  at: PlanToday;
  plan: PlanRecord;
  today: Day;
  catalog: PlanCatalog;
  names: PlanNames;
}) {
  const [adding, setAdding] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const sketch = sketchOf(at.parts[0], names.paths);
  const open = at.next && at.state !== "before" && openPart(at.next, names);
  const minutes = (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`;
  const firstDay = Math.max(1, Math.round(minutesIn(at.parts)));
  return (
    <div className="flex flex-col @2xl:min-h-96 @2xl:flex-row-reverse">
      {sketch && (
        <div
          data-ai-art-hide
          className="relative min-h-44 shrink-0 bg-surface-sunken @2xl:w-96"
        >
          <SkPicture />
          <Image
            key={sketch}
            src={sketch}
            alt=""
            fill
            sizes="(min-width: 768px) 384px, 100vw"
            className="object-cover"
          />
        </div>
      )}
      <div className={cn(PAD, "min-w-0 flex-1 font-ui")}>
        <p className="text-sm text-ink-muted">
          {at.state === "before"
            ? `Starts ${dayWords(plan.start, today)}`
            : `Today, day ${at.day} of ${at.days}`}
        </p>
        <Title className="mt-2 type-headline-l @2xl:type-headline-xl">
          {at.state === "rest"
            ? "Nothing to read today"
            : partsLabel(at.parts, names)}
        </Title>
        <p className="mt-3 flex items-start gap-2">
          {at.read.length > 0 && (
            <Check aria-hidden className="mt-0.5 size-5 shrink-0" />
          )}
          <span>
            {at.state === "before"
              ? `The first day’s reading, about ${minutes(firstDay)}.`
              : at.state === "rest"
                ? "Your next part is another day’s. Read on if you like."
                : at.state === "done"
                  ? "Today’s reading is done."
                  : at.read.length > 0
                    ? `${readLabel(at.read, at.parts.length, names)} About ${minutes(at.minutesToGo)} to go.`
                    : `About ${minutes(at.minutesToGo)}.`}
          </span>
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          {open && (
            <ButtonLink
              href={open.href}
              // One filled button at a time: the ask's own while it asks.
              variant={at.state === "read" && !adding ? "primary" : "secondary"}
            >
              {open.label}
            </ButtonLink>
          )}
          <CalendarLink
            hidden={adding}
            onClick={() => {
              setAdding(true);
              setDownloaded(false);
            }}
          />
          <a href="#plan-change" className={QUIET_LINK}>
            Change plan
          </a>
        </div>
        {adding && (
          <div className="mt-4">
            <CalendarAsk
              onDownload={(time) => {
                saveCalendar(plan.id, time, today, catalog, names);
                setAdding(false);
                setDownloaded(true);
              }}
              onClose={() => setAdding(false)}
            >
              This downloads a file to open in your calendar, with a reminder
              for each day’s reading.
            </CalendarAsk>
          </div>
        )}
        <Downloaded shown={downloaded} />
        <PlanProgress at={at} className="mt-9">
          {at.later && at.state !== "before" && (
            <p>{laterLabel(at.later, today, names)}</p>
          )}
        </PlanProgress>
      </div>
    </div>
  );
}

/** How much of the plan is read, and what is said beside it. */
function PlanProgress({
  at,
  className,
  children,
}: {
  at: PlanToday;
  className?: string;
  children?: ReactNode;
}) {
  const count = countLabel(at.doneCount, at.all);
  return (
    <div className={className}>
      <ProgressBar
        value={at.doneCount}
        max={at.all.length}
        min={1}
        label="Your plan"
        valueText={count}
      />
      <div className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-ink-muted">
        <p>{count}</p>
        {children}
      </div>
    </div>
  );
}

/* ---------- 4. welcome back ---------- */

/** What is read and what is next: "You have read Matthew 1 to 12. Matthew 13 is next." */
const whereAt = (at: PlanToday, names: PlanNames) =>
  [
    soFarLabel(
      at.all.filter((p) => at.done.has(p.key)),
      at.all,
      names,
    ),
    at.next && `${nextName(at.next, names)} is next.`,
  ]
    .filter(Boolean)
    .join(" ");

/** Back after days away: two ways on, never a count of what was missed. */
function Back({
  at,
  back,
  plan,
  today,
  names,
}: {
  at: PlanToday;
  back: WelcomeBack;
  plan: PlanRecord;
  today: Day;
  names: PlanNames;
}) {
  const { spread, move } = back;
  const ways = [
    spread && {
      title: "Keep the end date",
      words: spreadLabel(spread, back.pace, today),
      button: "Spread it out",
      change: spread.change,
    },
    {
      title: "Keep the same pace",
      words: moveLabel(back, today),
      button: "Move the end date",
      change: move.change,
    },
  ].filter((w) => w !== null);
  return (
    <>
      <div className={PAD}>
        <Title className="type-headline-l @2xl:type-headline-xl">
          Welcome back
        </Title>
        <p className="mt-3 font-ui">{whereAt(at, names)}</p>
      </div>
      <div
        className={cn(
          "grid divide-y divide-rule border-t border-rule font-ui",
          ways.length > 1 && "@2xl:grid-cols-2 @2xl:divide-x @2xl:divide-y-0",
        )}
      >
        {ways.map((way, i) => (
          <div
            key={way.button}
            className="flex flex-col items-start px-5 py-6 @2xl:px-10 @2xl:py-8"
          >
            <h3 className="font-reading text-xl">{way.title}</h3>
            <p className="mt-1 mb-5 text-sm text-ink-muted">{way.words}</p>
            <Button
              className="mt-auto"
              variant={i === 0 ? "primary" : "secondary"}
              onClick={() => changePlan(plan.id, way.change)}
            >
              {way.button}
            </Button>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- 5. change, pause, end ---------- */

/** A new length or last day for what is left; pausing and ending under them. */
function Change({
  at,
  plan,
  today,
  catalog,
  names,
}: {
  at: PlanToday;
  plan: PlanRecord;
  today: Day;
  catalog: PlanCatalog;
  names: PlanNames;
}) {
  const id = useId();
  const [day, setDay] = useState(at.end);
  // A length in place of the day, in days from today.
  const [long, setLong] = useState<number | null>(null);
  const [problem, setProblem] = useState(false);
  const [adding, setAdding] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [ending, setEnding] = useState(false);
  const from = today > plan.start ? today : plan.start;
  const last = long === null ? day : addDays(from, long - 1);
  const change = changeEnd(plan, today, last);
  // While the day typed makes no sense, the numbers stay the plan's.
  const end = change ? change.end : at.end;
  const days = daysBetween(from, end) + 1;
  const each = perDay(at.left, days);
  const lengths = planLengths("own", at.left, []).filter(
    (l) => addDays(from, l.days - 1) <= lastDay(plan),
  );
  const easier = endFor(at.left, from, 15);
  // The same last day: nothing to change.
  const changed = last !== at.end;
  const save = () => {
    if (!change) setProblem(true);
    else if (!changed || changePlan(plan.id, change)) closePlanAddress();
  };
  // The file holds the plan as this screen shows it, so a new last day is saved first.
  const download = (time: string) => {
    if (!change) return setProblem(true);
    if (changed && !changePlan(plan.id, change)) return;
    saveCalendar(plan.id, time, today, catalog, names);
    if (changed) return closePlanAddress();
    setAdding(false);
    setDownloaded(true);
  };
  return (
    <div className="grid grid-cols-1 @2xl:grid-cols-[minmax(0,1fr)_21rem] @2xl:grid-rows-[auto_1fr]">
      <div className={cn(PAD, "pb-4 @2xl:pb-0")}>
        <a href="#plan" className={QUIET_LINK}>
          Back to today
        </a>
        <Title className="mt-1 type-headline-m">Change plan</Title>
        <div className="mt-6 divide-y divide-rule border-t border-rule font-ui text-sm">
          <div className="py-3">
            {long === null ? (
              <Line id={`${id}-end`} label="Last day">
                <input
                  type="date"
                  aria-labelledby={`${id}-end`}
                  aria-describedby={problem ? `${id}-problem` : undefined}
                  aria-invalid={problem || undefined}
                  min={from}
                  max={lastDay(plan)}
                  value={day}
                  onChange={(e) => {
                    setDay(e.target.value);
                    setProblem(false);
                  }}
                  className={FIELD}
                />
              </Line>
            ) : (
              <Line id={`${id}-long`} label="Finish in">
                <Segmented
                  size="lg"
                  labelledBy={`${id}-long`}
                  options={lengths.map((l) => ({
                    value: l.days,
                    label: l.label,
                  }))}
                  value={long}
                  onChange={setLong}
                />
              </Line>
            )}
            {lengths.length > 0 && (
              <button
                type="button"
                className={QUIET_LINK}
                onClick={() => {
                  setLong(
                    long === null
                      ? firstLength("own", at.left, lengths).days
                      : null,
                  );
                  setProblem(false);
                }}
              >
                {long === null
                  ? "Set how long instead"
                  : "Set the last day instead"}
              </button>
            )}
          </div>
          <div className="py-4">
            <CalendarLink
              hidden={adding}
              onClick={() => {
                setAdding(true);
                setEnding(false);
                setDownloaded(false);
              }}
            />
            {adding && (
              <CalendarAsk
                button={changed ? "Save and download" : "Download"}
                onDownload={download}
                onClose={() => setAdding(false)}
              >
                This downloads a file to open in your calendar, with a reminder
                for each day left. If you added this plan before, delete its old
                reminders first.
              </CalendarAsk>
            )}
            {/* Not once the day differs: the file has the old one. */}
            <Downloaded shown={downloaded && !changed} />
          </div>
        </div>
      </div>
      <div
        className={cn(
          PAD,
          "flex flex-col justify-center border-y border-rule bg-surface-sunken font-ui @2xl:row-span-2 @2xl:border-y-0 @2xl:border-l",
        )}
      >
        <div aria-live="polite">
          <MinutesADay each={each} days={days} end={end} today={today} />
          {each >= HEAVY_MINUTES && easier > end && easier <= lastDay(plan) && (
            <p className="mt-3 text-sm text-ink-muted">
              That is a lot for most days. 15 minutes a day would finish on{" "}
              {dayWords(easier, today)}.
            </p>
          )}
        </div>
        {/* One filled button at a time: the ask's own while it asks. */}
        <Button
          className="mt-5 w-full"
          variant={ending || adding ? "secondary" : "primary"}
          onClick={save}
        >
          Save
        </Button>
        {problem && (
          <p id={`${id}-problem`} role="alert" className="mt-3 text-sm">
            {`Pick a last day from ${dayWords(from, today)} to ${dayWords(lastDay(plan), today)}.`}
          </p>
        )}
      </div>
      {/* After Save on a phone; under the form where there is room beside it. */}
      <div className="px-5 py-4 @2xl:px-10 @2xl:pt-0 @2xl:pb-10">
        <div className="@2xl:border-t @2xl:border-rule @2xl:pt-3">
          <div className="flex flex-wrap gap-x-6">
            <button
              type="button"
              className={QUIET_LINK}
              onClick={() => {
                if (changePlan(plan.id, { paused: today })) closePlanAddress();
              }}
            >
              Pause plan
            </button>
            <EndButton
              hidden={ending}
              onClick={() => {
                setEnding(true);
                setAdding(false);
              }}
            />
          </div>
          {ending && <EndAsk plan={plan} onKeep={() => setEnding(false)} />}
        </div>
      </div>
    </div>
  );
}

const END_ID = "plan-end";

/** End plan: it asks first (EndAsk), and has the focus back when kept. */
const EndButton = ({
  hidden,
  onClick,
}: {
  hidden: boolean;
  onClick: () => void;
}) => (
  <button
    id={END_ID}
    type="button"
    hidden={hidden}
    className={cn(QUIET_LINK, hidden && "hidden")}
    onClick={onClick}
  >
    End plan
  </button>
);

/** The ask before a plan ends. What was read is kept either way. */
function EndAsk({
  plan,
  leads = true,
  onKeep,
}: {
  plan: PlanRecord;
  /** Nothing else on the page is filled, so End plan is. */
  leads?: boolean;
  onKeep: () => void;
}) {
  const ask = useRef<HTMLDivElement>(null);
  useEffect(() => ask.current?.focus(), []);
  return (
    <div
      ref={ask}
      tabIndex={-1}
      role="group"
      aria-label="End plan"
      className={cn(PANEL_INSET, "mt-3 p-4 font-ui outline-none")}
    >
      <p className="text-base">
        End this plan? Everything you have read stays read.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          variant={leads ? "primary" : "secondary"}
          onClick={() => {
            if (changePlan(plan.id, { closed: "ended" })) closePlanAddress();
          }}
        >
          End plan
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            onKeep();
            requestAnimationFrame(() =>
              document.getElementById(END_ID)?.focus(),
            );
          }}
        >
          Keep it
        </Button>
      </div>
    </div>
  );
}

/** A paused plan asks nothing: where it is, and the way to pick it up. */
function Paused({
  at,
  plan,
  today,
  names,
  leads,
}: {
  at: PlanToday;
  plan: PlanRecord;
  today: Day;
  names: PlanNames;
  /** Nothing else on the page is filled, so Carry on is. */
  leads: boolean;
}) {
  const [ending, setEnding] = useState(false);
  return (
    <div className={cn(PAD, "font-ui")}>
      <div className="flex items-center gap-4">
        <HubMedallion sketch="road" icon={Route} large />
        <div className="min-w-0">
          <Title>Your plan is paused</Title>
          <p className="mt-1 text-sm text-ink-muted">{whereAt(at, names)}</p>
        </div>
      </div>
      <PlanProgress at={at} className="mt-6" />
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button
          variant={leads && !ending ? "primary" : "secondary"}
          onClick={() =>
            changePlan(plan.id, resumePlan(plan, at.all, at.done, today))
          }
        >
          Carry on
        </Button>
        <EndButton hidden={ending} onClick={() => setEnding(true)} />
      </div>
      {ending && (
        <EndAsk plan={plan} leads={leads} onKeep={() => setEnding(false)} />
      )}
    </div>
  );
}
