"use client";

import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { FocusCard } from "@/components/myrtle/focus-card";
import { usePath, usePathProgress } from "./path-context";
import { PathPassportButton } from "./path-passport-button";
import { count } from "@/lib/analytics";
import { cn } from "@/lib/cn";
import type { Backdrop } from "@/components/myrtle/art-swap";
import {
  FLOW_CHANGE,
  readFlow,
  sendFlow,
  sendFlowTo,
  type FlowSnapshot,
} from "@/lib/flow";
import {
  StopPartsAside,
  StopPartsSheet,
  slideCount,
  unreadLines,
  type StopPart,
} from "./stop-parts";
import { buttonClass } from "@/components/myrtle/button";
import { useProgress, useToday } from "@/lib/progress/hooks";
import { dueQuestionKeys } from "@/lib/progress/rules";
import { stopFinishedKey } from "@/lib/progress/path";
import {
  slideReadKey,
  STAMP_STEP,
  stepsBeforeStamp,
} from "@/lib/progress/slide-reads";
import { showsCheckpoints, stepsForMode } from "@/lib/progress/checkpoints";
import { markSeen } from "@/lib/progress/store";
import { useReadMark } from "@/lib/progress/use-read-mark";
import { holdPage, reducedMotion, takeDeckUp } from "@/lib/path-travel";
import { layUnder } from "@/lib/held-page";
import { SlidesLeft, stampWaits, type SlidesLeftValue } from "./slides-left";
import { StopNarrator, type RoadStop } from "./stop-narrator";
import { NarrationOptionsPanel } from "./narration-options-panel";
import { useBoardSound } from "./board-sound";
import * as soundCtl from "@/lib/sound/controller";
import { useFollowAlong } from "@/lib/prefs";
import { SoundMix } from "@/components/bible/sound-mix";
import { MusicNote } from "@/components/bible/music-note";
import { BedsHosted } from "@/components/bible/sound-bed";
import type { StopScript } from "@/lib/content/stop-narration";
import type { StopSound } from "@/lib/content/path-stops";

export type SessionStep = {
  /** The step's anchor ("where", "read-1", "check"…), kept in the URL hash. */
  id: string;
  /** The book of the idea the step is about: its deck sits in the top controls. */
  book?: string;
  /** Short name for the progress bar and the Continue button. */
  label: string;
  /** The step's heading. */
  title: ReactNode;
  /** Where the step sits, after the session's name at the top of the card,
   * like a breadcrumb: "Idea 1 of 2 · Genesis". Defaults to the label. */
  crumb?: string;
  /** Beside the crumb: a mark such as "Read". */
  mark?: ReactNode;
  /** A quiet link in the middle of the footer, e.g. to the full idea. */
  foot?: ReactNode;
  /** On the first step: a picture above the session's title. */
  lead?: ReactNode;
  /** A line held directly under the progress bar, the same spot on every
   * card of the step, however tall the card is (Rob, 2026-12-18: the deck
   * line "should sit directly below the progress bar and not move"). */
  pin?: ReactNode;
  /** The heading is for screen readers only (the session's title says it). */
  quietTitle?: boolean;
  content: ReactNode;
  /** A picture to show faint behind the card on a wider screen; a step
   * without one keeps the picture before it. */
  backdrop?: Backdrop;
  /** The step asks questions: its segment of the bar ends in a diamond. */
  quiz?: boolean;
  /** The step is left out when none of these question keys is due for review
   * today. Decided once, when the stop opens, so the count holds. */
  skipUnlessDue?: string[];
  /** On the last step, the main button in the footer (Continue's place). */
  action?: ReactNode;
  /** In the stop's parts list, after the step's name ("Noah and the flood"). */
  about?: string;
  /** Its one line in the parts list when it is a single slide ("3 questions"). */
  slide?: string;
};

const ReviewShown = createContext(false);

/** Whether this stop shows a Review step (its cards ride on Reflect if not). */
export function useReviewShown() {
  return useContext(ReviewShown);
}

const PRIMARY = `${buttonClass()} whitespace-nowrap`;
const QUIET = buttonClass("quiet");
/** A footer button's words: hidden on a phone beside a side action. */
const ARROW_ONLY = "max-sm:group-has-[[data-side-action]]/foot:sr-only";
/** A footer button gone arrow-only: its padding narrows to match (320 fits). */
const ARROW_PAD = "max-sm:group-has-[[data-side-action]]/foot:px-3";

/**
 * A Path session, one step at a time, on a card like an idea's
 * (IdeaCardFlow): full screen on a phone; on a wider screen a framed card
 * over the step's picture, faint across the screen. A progress bar that
 * fills as the reader moves on, the step on its own, then Back and Continue;
 * the arrow keys do the same. A question waits for its answer before
 * Continue shows. Every step is rendered (so quizzes and notes keep
 * their state and a step reached by a link opens straight away); only the
 * current one shows. The step is kept in the URL hash, so "Return to Session
 * N" and reloads land on it. Moving focuses the new step's heading, so a
 * screen reader starts there. Reading is never gated.
 */
export function SessionSteps({
  steps: allSteps,
  backHref,
  backLabel,
  title,
  when,
  overline,
  session,
  narration,
  sound,
}: {
  /** Where the path is narrated: the stop read aloud from its foot bar. */
  narration?: { script: StopScript; road: RoadStop[] };
  /** What plays under the stop: its music and scene, carried on from the
   * board under the deck (path-sound-under-deck). */
  sound?: StopSound;
  /** The stop's id: a deck that arrives from the board slides up. */
  session?: string;
  steps: SessionStep[];
  backHref: string;
  backLabel: string;
  /** The session's title: the page's h1, large on the first step. */
  title: string;
  /** When the stop happens, one line under the title on the first step. */
  when?: string;
  /** In the footer on the first step, where Back would be ("Session 1 of 16"),
   * so the card itself reads like the opening of a story book. */
  overline: ReactNode;
}) {
  const path = usePath();
  const progress = useProgress();
  const standing = usePathProgress();
  const today = useToday();
  // Which skippable steps to leave out, fixed the first time the reader's
  // records are in; until then every step shows.
  const [skipped, setSkipped] = useState<string[] | null>(null);
  if (!skipped && progress && today)
    setSkipped(
      allSteps
        .filter(
          (s) =>
            s.skipUnlessDue &&
            dueQuestionKeys(progress, today, s.skipUnlessDue).length === 0,
        )
        .map((s) => s.id),
    );
  // only the mode's turning matters to the parts, not every progress write
  const explorer = !!progress && !showsCheckpoints(progress);
  const steps = useMemo(
    () =>
      stepsForMode(
        skipped ? allSteps.filter((s) => !skipped.includes(s.id)) : allSteps,
        { mode: explorer ? { mode: "explorer", at: 0 } : null },
      ),
    [allSteps, skipped, explorer],
  );
  const reviewShown = steps.some((s) => s.id === "review");
  const following = useFollowAlong();
  const beds = useBoardSound(sound, true);
  const [wanted, setIndex] = useState(0);
  // The records can arrive after the hash set the step (a reload on
  // #reflect), shortening the list under it: never point past the end.
  const index = Math.min(wanted, Math.max(0, steps.length - 1));
  // Arriving from the board (the move to the next stop): the deck slides up.
  useLayoutEffect(() => {
    if (!session || !takeDeckUp(session) || reducedMotion()) return;
    const deck = sections.current[0]?.closest<HTMLElement>(".focus-card");
    if (!deck) return;
    const move = { duration: 520, easing: "cubic-bezier(.2,.7,.2,1)" };
    // over the board it came from, which stays until it is covered
    layUnder(
      deck.animate([{ translate: "0 110%" }, { translate: "0 0" }], move),
    );
    holdPage(move.duration);
  }, [session]);
  const headings = useRef<Array<HTMLHeadingElement | null>>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const total = steps.length;
  // A sequence inside the step showing (cards, questions): Continue moves
  // through it first (lib/flow.ts).
  const [seenFlow, setSeenFlow] = useState<{
    /** The step it was read from. */
    at: number;
    flow: FlowSnapshot | null;
    /** The step holds a sequence, whether or not it has said its place. */
    steps: boolean;
  } | null>(null);
  // the last step's place is never taken for the new one's
  const flowHere = seenFlow?.at === index ? seenFlow : null;
  const flow = flowHere?.flow ?? null;
  const sections = useRef<Array<HTMLElement | null>>([]);

  // Behind the card: this step's picture, or the last one before it.
  const backdrop = steps
    .slice(0, index + 1)
    .findLast((st) => st.backdrop)?.backdrop;

  // Open on the step named in the hash, and follow later hash changes.
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      let i = steps.findIndex((s) => s.id === id);
      // A link to a step this stop left out (a Review not due, a checkpoint
      // an Explorer doesn't see) lands on the one after it, and the hash
      // follows.
      if (i < 0) {
        const at = allSteps.findIndex((s) => s.id === id);
        if (at >= 0) {
          i = steps.findIndex((s) => allSteps.indexOf(s) > at);
          if (i >= 0)
            history.replaceState(history.state, "", `#${steps[i].id}`);
        }
      }
      if (i >= 0) setIndex(i);
    };
    fromHash();
    // Landing on a #step anchor (coming back from the reader) makes the
    // browser scroll the card's overflow-hidden frame to reveal the step,
    // shifting the whole card up and sideways. The frame never scrolls on
    // its own, so put it back.
    const settle = () => {
      // the step's own scroller opens at its top, the way the card did before
      if (!moved.current && scroller.current) scroller.current.scrollTop = 0;
      for (
        let el = scroller.current?.parentElement;
        el && el !== document.body;
        el = el.parentElement
      ) {
        if (el.scrollTop) el.scrollTop = 0;
        if (el.scrollLeft) el.scrollLeft = 0;
      }
    };
    const raf = requestAnimationFrame(settle);
    const late = window.setTimeout(settle, 150);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(late);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [steps, allSteps, skipped]);

  useEffect(() => {
    if (!moved.current) return;
    scroller.current?.scrollTo({ top: 0 });
    headings.current[index]?.focus({ preventScroll: true });
  }, [index]);

  // read before paint, so the bar and the count never show the last step's
  // place in the new one
  useLayoutEffect(() => {
    const sec = sections.current[index];
    const read = () =>
      setSeenFlow({
        at: index,
        flow: readFlow(sec),
        steps: !!sec?.querySelector("[data-flow]"),
      });
    read();
    sec?.addEventListener(FLOW_CHANGE, read);
    return () => sec?.removeEventListener(FLOW_CHANGE, read);
  }, [index]);

  // The stop's slides, step by step, as its decks name them (mock B): read
  // from the page, so the list and the bar always match the cards shown.
  const [named, setNamed] = useState<{
    steps: SessionStep[];
    names: Array<string[] | null>;
  } | null>(null);
  // names read for other steps (a mode just turned) say nothing of these
  const names = named?.steps === steps ? named.names : null;
  useLayoutEffect(() => {
    setNamed({
      steps,
      names: steps.map((_, i) => {
        const cards = sections.current[i]?.querySelectorAll<HTMLElement>(
          '[aria-roledescription="card deck"] [role="group"][data-slide-name]',
        );
        return cards?.length
          ? [...cards].map((c) => c.dataset.slideName ?? "")
          : null;
      }),
    });
  }, [steps]);
  const parts: StopPart[] = steps.map((s) => ({
    label: s.label,
    about: s.about,
    slide: s.slide,
    quiz: s.quiz,
    names: names?.[steps.indexOf(s)] ?? null,
  }));
  // the slide shown in the step: its deck's card
  const slideAt = parts[index]?.names ? (flow?.at ?? 0) : 0;
  const slidesBefore = parts
    .slice(0, index)
    .reduce((n, p) => n + slideCount(p), 0);
  const slideNow = slidesBefore + slideAt + 1;
  const slideTotal = parts.reduce((n, p) => n + slideCount(p), 0);
  // a part picked from the list: the narrator goes there too
  const [seek, setSeek] = useState<{
    step: number;
    name?: string;
    n: number;
  }>();
  /** From the parts list: to a step, and in its deck to a slide. */
  function pick(step: number, slide: number) {
    if (step !== index) go(step);
    setSeek((s) => ({
      step,
      name: parts[step]?.names?.[slide],
      n: (s?.n ?? 0) + 1,
    }));
    // while the narrator reads with Follow along on, the voice leads: it
    // goes to the part and the deck follows it there, so two never turn the
    // deck at once
    const now = soundCtl.getSound().now;
    if (
      !parts[step]?.names ||
      (narration && following && now?.source === "path" && now.playing)
    )
      return;
    // once the step shows, its deck can turn
    requestAnimationFrame(() =>
      requestAnimationFrame(() => sendFlowTo(sections.current[step], slide)),
    );
  }
  // a slide is ticked in the list once read, not for being passed
  const read =
    session && progress
      ? (i: number, slide: number) =>
          Object.hasOwn(
            progress.seen,
            slideReadKey(session, steps[i]?.id ?? "", slide),
          )
      : undefined;
  // What the stop asks for before its stamp: every slide before Reflect. A
  // stop already stamped has its reading; its questions wait for the gilt.
  const asked = stepsBeforeStamp(steps);
  const row = [
    ...(standing?.sessions ?? []),
    ...(standing?.sideStops ?? []),
  ].find((s) => s.id === session);
  const counted = (i: number, slide: number) =>
    !!read?.(i, slide) ||
    (!!row?.complete && (!!row.gilt || !steps[i]?.quiz)) ||
    // Reflect and what follows it are not asked for: filled once passed
    (i >= asked && i < index);
  // (known once the decks have named their slides)
  const left: Omit<SlidesLeftValue, "go"> | null =
    read && names
      ? {
          marks: parts.slice(0, asked).flatMap((p, i) =>
            Array.from({ length: slideCount(p) }, (_, slide) => ({
              quiz: !!p.quiz,
              read: counted(i, slide),
            })),
          ),
          unread: unreadLines(parts.slice(0, asked), read),
          stamped: !!row?.complete,
        }
      : null;
  const list = { parts, index, at: slideAt, pick, read };
  /** The first step at its first slide: a Play from the board starts the
   * stop over, even on a page kept from an earlier visit. */
  function toTop() {
    if (index !== 0) go(0);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => sendFlowTo(sections.current[0], 0)),
    );
  }

  // the last part of the step shown: one count a visit
  const said = useRef(false);
  useEffect(() => {
    if (index !== total - 1 || total < 1 || said.current || !path || !session)
      return;
    said.current = true;
    count("path_step_done", { path: path.id, step: session });
  }, [index, total, path, session]);

  // Each slide's read mark: on screen long enough to read it, or for
  // questions, answered (lib/progress/slide-reads.ts).
  const shownKey = session
    ? slideReadKey(session, steps[index]?.id ?? "", slideAt)
    : null;
  const shownQuiz = !!steps[index]?.quiz;
  // Questions count once answered: through to their end with none waiting.
  // Before their state is known (no snapshot yet) they wait too; a step of
  // questions with nothing to step through counts by its time on screen.
  const unanswered =
    shownQuiz &&
    (flow ? flow.more || !!flow.wait : !flowHere || flowHere.steps);
  // the voice sets the pace of a slide it reads, from whenever it starts
  const { now } = soundCtl.useSound();
  const alreadyRead = !!shownKey && !!progress?.seen[shownKey];
  useReadMark(
    shownKey,
    () => {
      const sec = sections.current[index];
      const card = shownQuiz
        ? null
        : sec?.querySelectorAll(
            '[aria-roledescription="card deck"] [role="group"][data-slide-name]',
          )[slideAt];
      return card ?? sec;
    },
    {
      hold: unanswered,
      read: alreadyRead,
      narrated: !!narration && now?.source === "path" && now.playing,
    },
  );

  // Reaching the stamp slide with every slide read finishes the stop: its
  // ink stamp, whichever mode the reader is in, with nothing to tap
  // (passport-two-stamps). Skipped slides hold it back
  // (stamp-needs-every-slide-read); a stop already stamped keeps its mark.
  const stampDue =
    steps[index]?.id === STAMP_STEP && !!left && left.unread.length === 0;
  useEffect(() => {
    if (stampDue && path && session)
      markSeen([stopFinishedKey(path.id, session)]);
  }, [stampDue, path, session]);

  const turn = (dir: 1 | -1) => sendFlow(sections.current[index], dir);
  const moreInside = !!flow?.more;
  // A question not yet answered: no Continue, as on an idea's questions.
  const waiting = !!flow?.wait;
  const backInside = !!flow?.back;

  function go(i: number) {
    const next = Math.max(0, Math.min(total - 1, i));
    moved.current = true;
    setIndex(next);
    history.replaceState(history.state, "", `#${steps[next].id}`);
  }

  const here = steps[index];
  const after = steps[index + 1];
  // What the arrow keys do: the same as the buttons showing. The first move
  // through the deck lets the stop's sound in (a tap or a key: the
  // browser's rule), as the first move along the board does.
  const onForward = waiting
    ? null
    : moreInside
      ? () => {
          beds.start();
          turn(1);
        }
      : after
        ? () => {
            beds.start();
            go(index + 1);
          }
        : null;
  const onBack = backInside
    ? () => turn(-1)
    : index > 0
      ? () => go(index - 1)
      : null;

  return (
    <ReviewShown.Provider value={reviewShown}>
      <SlidesLeft.Provider value={left && { ...left, go: pick }}>
        <BedsHosted.Provider value={beds.started && (beds.music || beds.scene)}>
          <FocusCard
            className="session-focus"
            // on a path the passport is the award, not a book's deck (Rob,
            // 2026-12-13); a session outside a path keeps the deck
            corner={path ? <PathPassportButton /> : undefined}
            deck={here.book ?? steps.find((st) => st.book)?.book}
            label={title}
            caption={
              <span className="flex min-w-0 items-center gap-x-1.5 max-sm:flex-col max-sm:items-start">
                {/* On a phone two lines: the Path's name over the step and its
                  slide (path-phone-topbar-name, mock B). */}
                <span
                  data-bar-path
                  className="max-w-full truncate type-ui-caption sm:hidden"
                >
                  {backLabel}
                </span>
                <span className="min-w-0 shrink-[3] truncate max-sm:hidden">
                  {index === 0 ? backLabel : title}
                </span>
                <ChevronRight
                  aria-hidden
                  className="size-3 shrink-0 max-sm:hidden"
                />
                <span
                  data-bar-step
                  className="flex max-w-full min-w-0 items-center gap-1 text-ink sm:gap-1.5"
                >
                  <span className="min-w-0 truncate">
                    {/* on a phone the parts list's short name ("Read 1"),
                      so it is never cut */}
                    <span className="sm:hidden">{here.label}</span>
                    <span className="max-sm:hidden">
                      {here.crumb ?? here.label}
                    </span>
                  </span>
                  {/* on a phone the progress bar's filled slides say it, and
                    "Read 1 Read" would say the word twice */}
                  {here.mark && (
                    <span className="contents max-sm:hidden">{here.mark}</span>
                  )}
                  {/* never cut, however long the step's name; the head's own
                    count says it to a screen reader */}
                  <span
                    aria-hidden
                    data-bar-count
                    className="shrink-0 text-ink-muted tabular-nums sm:hidden"
                  >
                    · {slideNow}
                    {/* a very narrow phone keeps the step whole instead */}
                    <span className="max-[374px]:hidden"> of {slideTotal}</span>
                  </span>
                </span>
              </span>
            }
            tools={<StopPartsSheet {...list} />}
            aside={<StopPartsAside {...list} />}
            // on a phone the bar says it; the count stays for screen readers
            status={
              <span className="max-sm:sr-only">
                Slide {slideNow} of {slideTotal}
              </span>
            }
            leave={{
              href: backHref,
              label: `Leave this step: back to ${backLabel}`,
            }}
            progress={{
              count: total,
              at: index,
              label: "Parts of this step",
              part:
                flow?.count && flow.count > 1 && flow.at !== undefined
                  ? { at: flow.at, count: flow.count }
                  : undefined,
              select: {
                go,
                name: (i) =>
                  `Part ${i + 1} of ${total}: ${steps[i].label}${steps[i].quiz ? " (questions)" : ""}${left && i < asked ? (Array.from({ length: slideCount(parts[i]) }).every((_, k) => counted(i, k)) ? ", read" : ", unread") : ""}`,
              },
              marked: (i) => !!steps[i].quiz,
              slides: (i) => slideCount(parts[i]),
              read: session ? counted : undefined,
            }}
            backdrop={backdrop}
            onForward={onForward}
            onBack={onBack}
            scroller={scroller}
            fadeMore
            footer={
              // Back flush left, the card's one side action in the centre; on a
              // phone a side action (data-side-action) leaves Back and Continue
              // their arrows, labels kept for screen readers (Rob, 2026-12-18).
              <div className="group/foot grid w-full grid-cols-[auto_1fr_auto] items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                {index > 0 || backInside ? (
                  <button
                    type="button"
                    onClick={() => (backInside ? turn(-1) : go(index - 1))}
                    className={`${QUIET} -ml-3 min-w-11 justify-self-start`}
                  >
                    <ArrowLeft aria-hidden className="size-4" />
                    <span className={ARROW_ONLY}>Back</span>
                  </button>
                ) : (
                  <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 type-ui-caption text-ink-muted">
                    {overline}
                  </p>
                )}
                <span className="flex min-w-0 items-center gap-x-2 justify-self-center type-ui-caption sm:gap-x-4">
                  {narration && session && (
                    <StopNarrator
                      script={narration.script}
                      beds={beds}
                      road={narration.road}
                      stepIds={steps.map((st) => st.id)}
                      index={index}
                      go={go}
                      toTop={toTop}
                      flow={flow}
                      turn={turn}
                      seek={seek}
                      session={session}
                      label={title}
                    />
                  )}
                  {!narration && (beds.music || beds.scene) && (
                    // a stop not read aloud: the levels alone, as on the board
                    // (on the media host: rests with it, media-fail-soft)
                    <span
                      className="flex items-center font-ui"
                      data-side-action
                      data-listen
                    >
                      <SoundMix
                        id="stop-sound"
                        heading="Under the step"
                        voice={false}
                        end
                        mix={beds.mix}
                        onLevel={beds.setLevel}
                        music={beds.music}
                        sound={beds.scene}
                        draft={beds.draft}
                        playing={beds.started}
                        bedsOn={beds.started}
                        className="size-11"
                      />
                    </span>
                  )}
                  {!narration && beds.note && (
                    <MusicNote
                      piece={beds.note.piece}
                      shown={beds.note.shown}
                      className="pointer-events-none fixed bottom-20 left-4 sm:absolute"
                    />
                  )}
                  {here.foot}
                </span>
                {waiting ? null : moreInside ? (
                  <button
                    type="button"
                    onClick={() => {
                      beds.start();
                      turn(1);
                    }}
                    className={`${PRIMARY} ${ARROW_PAD} justify-self-end`}
                  >
                    <span className={ARROW_ONLY}>
                      {flow!.label}
                      {flow!.sub && (
                        <span className="text-on-ink/70 tabular-nums">
                          {" "}
                          · {flow!.sub}
                        </span>
                      )}
                    </span>
                    <ArrowRight aria-hidden className="size-4" />
                  </button>
                ) : after ? (
                  <button
                    type="button"
                    onClick={() => {
                      beds.start();
                      go(index + 1);
                    }}
                    // the stamp slide's way back to what is unread is the
                    // filled button: the way on goes quiet beside it
                    className={`${here.id === STAMP_STEP && stampWaits(left) ? `${QUIET} whitespace-nowrap` : PRIMARY} ${ARROW_PAD} justify-self-end`}
                  >
                    <span className={ARROW_ONLY}>
                      Continue
                      <span className="max-sm:sr-only">: {after.label}</span>
                    </span>
                    <ArrowRight aria-hidden className="size-4" />
                  </button>
                ) : (
                  <span className="justify-self-end">{here.action}</span>
                )}
              </div>
            }
          >
            {/* Centred in the card when the step is shorter than the card. */}
            <div className="flex min-h-full flex-col">
              {/* The first step's lead runs the card's full width from under the
          progress bar (Rob, 2026-12-13: "bleed it into the top of the step
          and be full width with a max height"). */}
              {index === 0 && steps[0].lead && (
                <div className="shrink-0">{steps[0].lead}</div>
              )}
              {here.pin && (
                <div className="mx-auto w-full max-w-2xl shrink-0 px-5 pt-(--space-2) sm:px-7 md:px-0 lg:px-8">
                  {here.pin}
                </div>
              )}
              {/* The body centres in the space under the pin (or the bar), and
                a step taller than the card starts from the top and scrolls:
                the wrapper grows with its content, so centring never clips. */}
              <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 pb-10 sm:px-7 md:px-0 lg:px-8">
                <header className="pt-(--space-3)">
                  <h1
                    className={cn(
                      "text-balance",
                      index === 0 ? "text-center type-headline-m" : "sr-only",
                    )}
                  >
                    {title}
                  </h1>
                  {when && index === 0 && (
                    <p className="mt-(--space-1) text-center type-ui-body text-ink-muted">
                      {when}
                    </p>
                  )}
                </header>

                {narration &&
                  index === 0 &&
                  narration.road[0]?.id === session && (
                    <NarrationOptionsPanel />
                  )}

                {steps.map((s, i) => (
                  <section
                    key={s.id}
                    ref={(el) => {
                      sections.current[i] = el;
                    }}
                    id={s.id}
                    data-step
                    hidden={i !== index}
                    aria-labelledby={`${s.id}-h`}
                    // scroll-mt: a #step anchor lands on the card's top, not 20px past it
                    // (the header above the steps), so Go further, a long step, keeps its place
                    className={cn(
                      "step-in scroll-mt-5",
                      index === 0 && "pt-(--space-4)",
                    )}
                  >
                    <h2
                      id={`${s.id}-h`}
                      ref={(el) => {
                        headings.current[i] = el;
                      }}
                      tabIndex={-1}
                      className={cn(
                        "type-headline-m text-balance outline-none",
                        s.quietTitle && "sr-only",
                      )}
                    >
                      {s.title}
                    </h2>
                    <div
                      className={s.quietTitle ? undefined : "mt-(--space-5)"}
                    >
                      {s.content}
                    </div>
                  </section>
                ))}
                <p aria-live="polite" className="sr-only">
                  Part {index + 1} of {total}: {here.label}
                </p>
              </div>
            </div>
          </FocusCard>
        </BedsHosted.Provider>
      </SlidesLeft.Provider>
    </ReviewShown.Provider>
  );
}
