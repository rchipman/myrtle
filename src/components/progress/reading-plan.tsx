"use client";

/**
 * Reading plans on My Journey (reading-plans-page, Rob's mock C): one panel
 * above the Cards row that is, in turn, the plans to choose from, the one
 * chosen being set up, and today's reading. Shown only where accounts are
 * open; signed out, a plan stays in this browser like the rest of a reader's
 * progress. The words and lengths are lib/progress/plan-words.ts's, the
 * sharing out lib/progress/plans.ts's.
 */
import { Check, ChevronRight, Route } from "lucide-react";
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
import {
  countLabel,
  dayWords,
  firstLength,
  goodStart,
  HEAVY_MINUTES,
  lastStart,
  laterLabel,
  minutesIn,
  openPart,
  partsLabel,
  perDay,
  PLAN_STARTS,
  planLengths,
  planName,
  planToday,
  readLabel,
  START_TITLE,
  startWhat,
  type PlanNames,
  type PlanStart,
  type PlanToday,
} from "@/lib/progress/plan-words";
import {
  endFor,
  planParts,
  plansByStart,
  runningPlan,
  type PlanCatalog,
  type PlanPart,
} from "@/lib/progress/plans";
import { changePlan, startPlan } from "@/lib/progress/store";
import { PANEL_RAISED, QUIET_LINK } from "@/lib/ui";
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

/**
 * The plan being set up, from the address (#plan-nt), so the browser's Back
 * goes to the list and a set-up has a link of its own.
 */
export function usePlanOpen(): PlanStart | null {
  return useSyncExternalStore(
    (on) => {
      window.addEventListener("hashchange", on);
      window.addEventListener("popstate", on);
      return () => {
        window.removeEventListener("hashchange", on);
        window.removeEventListener("popstate", on);
      };
    },
    () => PLAN_STARTS.find((s) => location.hash === `#plan-${s}`) ?? null,
    () => null,
  );
}

/** The panel: today's reading while a plan runs, else choosing and setting up. */
export function ReadingPlan({
  progress,
  today,
  paths,
  ideaTitles,
  open,
}: {
  progress: ProgressState;
  today: Day;
  /** The paths a reader can walk, as the hub has them. */
  paths: PathInfo[];
  ideaTitles?: Record<string, string>;
  /** The start being set up (usePlanOpen). */
  open: PlanStart | null;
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
  const moment = reading ? "today" : (open ?? "choose");
  const loading = !catalog && Boolean(plan || open);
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
        <PlanSkeleton moment={plan ? "today" : "setup"} />
      ) : reading ? (
        <TodayPart at={reading} plan={plan!} today={today} names={names} />
      ) : open && catalog ? (
        <SetUp key={open} start={open} catalog={catalog} today={today} />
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
    // The plan shows from here on: its set-up's address goes, so a reload or
    // a shared link opens My Journey as it is.
    if (made)
      history.replaceState(
        history.state,
        "",
        `${location.pathname}${location.search}`,
      );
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
            <>
              <p className="text-sm text-ink-muted">About</p>
              <p className="font-reading text-7xl leading-none tabular-nums">
                {each}
              </p>
              <p className="mt-1">
                {each === 1 ? "minute" : "minutes"}
                {days === 1
                  ? `, on ${dayWords(end, today)}`
                  : ` a day, to ${dayWords(end, today)}`}
              </p>
            </>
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
  names,
}: {
  at: PlanToday;
  plan: PlanRecord;
  today: Day;
  names: PlanNames;
}) {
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
        {open && (
          <ButtonLink
            href={open.href}
            variant={at.state === "read" ? "primary" : "secondary"}
            className="mt-5"
          >
            {open.label}
          </ButtonLink>
        )}
        <ProgressBar
          className="mt-9"
          value={at.doneCount}
          max={at.all.length}
          min={1}
          label="Your plan"
          valueText={countLabel(at.doneCount, at.all)}
        />
        <div className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-sm text-ink-muted">
          <p>{countLabel(at.doneCount, at.all)}</p>
          {at.later && at.state !== "before" && (
            <p>{laterLabel(at.later, today, names)}</p>
          )}
        </div>
      </div>
    </div>
  );
}
