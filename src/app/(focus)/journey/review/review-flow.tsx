"use client";
import { VerseLink, VerseRule } from "@/components/myrtle/verse-rule";
import Link from "@/components/myrtle/link";
import Image from "@/components/myrtle/media-image";
import {
  ChartNoAxesColumn,
  Clock,
  Layers,
  type LucideIcon,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { BOOKS, bookSlug } from "@/lib/bible/books";
import { LookItUp } from "@/components/progress/look-it-up";
import { CARD, PANEL_RAISED } from "@/lib/ui";
import type { ReviewQuestion } from "@/app/(site)/journey/journey-view";

const noSubscribe = () => () => {};
import { Button, ButtonLink } from "@/components/myrtle/button";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { QuizChoice, type ChoiceState } from "@/components/myrtle/quiz-choice";
import { SpeechText } from "@/components/myrtle/speech-text";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { milestoneReason } from "@/components/progress/moments";
import { displayFace, type CardFaceView } from "@/lib/card-faces";
import type { Station } from "@/lib/content/schema";
import { daysBetween, localDay, type Day } from "@/lib/progress/dates";
import {
  useFetchedJson,
  useJourney,
  type JourneyData,
} from "@/lib/progress/hooks";
import {
  buildReview,
  sittingResult,
  type DueQuestion,
  type ReviewItem,
} from "@/lib/progress/milestone-review";
import {
  journeySummary,
  MIN_CARDS_FOR_REVIEW,
  type OpenMilestone,
} from "@/lib/progress/milestones";
import { dueReviewsFor, isPass, questionKey } from "@/lib/progress/rules";
import type { ProgressState } from "@/lib/progress/model";
import {
  getProgress,
  markSeen,
  recordMilestoneReview,
  recordQuizAnswer,
} from "@/lib/progress/store";
import { cn } from "@/lib/cn";
import { ProgressBar } from "@/components/myrtle/progress-bar";
import { FlowSkeleton } from "@/components/myrtle/skeletons";

const LETTERS = "ABCDE";

/** No milestone: a sitting of the questions due today alone. */
type Sitting = { milestone: OpenMilestone | null; items: ReviewItem[] };

type Result = ReturnType<typeof sittingResult> & {
  passed: boolean;
  /** The station the road opened to, if passing moved the reader on. */
  opened: Station | null;
  /** The station after the reviewed one and the XP still needed, when not yet open. */
  ahead: { station: Station; toNext: number } | null;
  /** Another review still waiting after this one. */
  next: OpenMilestone | null;
  /** Questions still due once this sitting is done (a sitting holds eight at most). */
  moreDue: number;
};

type Phase =
  | { name: "intro" }
  | {
      name: "item";
      sitting: Sitting;
      index: number;
      picked: Record<string, number>;
    }
  | { name: "result"; sitting: Sitting; result: Result };

/** What a review row and a question name: the card's title, book and art. */
type About = { title: string; bookTitle: string; src?: string };

const NUMBER = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
];
const numberWord = (n: number) => NUMBER[n] ?? String(n);

/** The progress and day to plan from: the store's now, in a handler. */
type Now = { progress: ProgressState; today: Day };
const storeNow = (): Now => ({
  progress: getProgress(),
  today: localDay(Date.now()),
});

/** The summary for a moment (handlers run after a record, before React re-renders). */
function summaryAt(data: JourneyData, { progress, today }: Now) {
  return journeySummary(
    progress,
    data.catalog,
    data.stations,
    data.awards,
    today,
  );
}

/** The summary from the store right now. */
const freshSummary = (data: JourneyData) => summaryAt(data, storeNow());

/** "yesterday", "on Sunday" within the week, else "on 3 December". */
function onDay(day: Day, today: Day): string {
  const n = daysBetween(day, today);
  if (n <= 0) return "today";
  if (n === 1) return "yesterday";
  const d = new Date(`${day}T12:00:00Z`);
  return `on ${d.toLocaleDateString(
    "en-GB",
    n < 7
      ? { weekday: "long", timeZone: "UTC" }
      : { day: "numeric", month: "long", timeZone: "UTC" },
  )}`;
}

/**
 * The one review (review-merge, Rob's mock A, 2026-12-15): what is ready and
 * why, row by row (the questions due today first, then the weakest cards),
 * then one item at a time, then the result. A milestone that is waiting names
 * the sitting; with none, the questions due today make it alone. Passing a
 * milestone's review (80% or more) celebrates and names what opened.
 * Otherwise "Let's go over these once more": the cards behind the missed
 * items, then a fresh seeded set at once. No limit, no cooldown, no penalty
 * (docs/STYLE_GUIDE.md, "Feedback tone").
 */
export function MilestoneReview({
  faces,
  data,
}: {
  faces: CardFaceView[];
  data: JourneyData;
}) {
  const j = useJourney(data);
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  // ?m=book:genesis opens that review, from My Journey's "Ready for you"
  const wanted = useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(location.search).get("m"),
    () => null,
  );
  // each card's questions by key, so a due question finds its card
  const byKey = useMemo(() => {
    const m = new Map<string, { face: CardFaceView; i: number }>();
    for (const face of faces)
      face.questions.forEach((q, i) =>
        m.set(questionKey(q.quiz, q.id), { face, i }),
      );
    return m;
  }, [faces]);
  // a due question with no card (a book's own quiz) needs the full list, and
  // keeps it while its sitting runs (answering it takes it off j.due)
  const unmatched =
    !!j &&
    (j.due.some((c) => !byKey.has(questionKey(c.quiz, c.q))) ||
      (phase.name !== "intro" &&
        phase.sitting.items.some(
          (i) => i.quiz && !byKey.has(questionKey(i.quiz.quiz, i.quiz.q)),
        )));
  const review = useFetchedJson<Record<string, ReviewQuestion>>(
    unmatched ? "/api/journey/review" : null,
  );

  function dueAt(now: Now): DueQuestion[] {
    return dueReviewsFor(now.progress, now.today).flatMap(
      (c): DueQuestion[] => {
        const k = questionKey(c.quiz, c.q);
        const hit = byKey.get(k);
        if (hit)
          return [
            {
              quiz: c.quiz,
              book: hit.face.book,
              idea: hit.face.idea,
              question: hit.face.questions[hit.i],
            },
          ];
        const r = review?.[k];
        return r
          ? [
              {
                quiz: r.quiz.id,
                book: r.quiz.book,
                idea: r.quiz.idea,
                question: r.question,
              },
            ]
          : [];
      },
    );
  }

  function about(item: ReviewItem): About {
    const face = faces.find((f) => f.idea === item.idea);
    if (face)
      return {
        title: face.title,
        bookTitle: face.bookTitle,
        src: face.image?.src,
      };
    const r = item.quiz && review?.[questionKey(item.quiz.quiz, item.quiz.q)];
    return { title: r ? r.where.title : "", bookTitle: r ? r.bookTitle : "" };
  }

  /** The sitting as it stands now: the same until something is answered. */
  function plan(
    milestone: OpenMilestone | null,
    now: Now = storeNow(),
  ): Sitting | null {
    const sum = summaryAt(data, now);
    const mine = new Set(sum.cards.map((c) => c.idea));
    const { progress } = now;
    const before = milestone
      ? progress.milestones.filter((m) => m.milestone === milestone.id).length
      : progress.answers.length;
    const items = buildReview({
      collected: milestone ? faces.filter((f) => mine.has(f.idea)) : [],
      all: faces,
      weakness: new Map(sum.cards.map((c) => [c.idea, c.weakness])),
      seed: `${milestone?.id ?? "due"}#${before}`,
      due: dueAt(now),
    });
    return items.length ? { milestone, items } : null;
  }

  function start(sitting: Sitting | null) {
    if (!sitting) return;
    setPhase({ name: "item", sitting, index: 0, picked: {} });
  }

  function finish(sitting: Sitting, picked: Record<string, number>) {
    const before = freshSummary(data);
    const res = sittingResult(sitting.items, picked);
    if (sitting.milestone)
      recordMilestoneReview({
        milestone: sitting.milestone.id,
        right: res.right,
        total: res.total,
        shown: res.shown,
        missed: res.missed,
      });
    const after = freshSummary(data);
    const passed = isPass(res);
    const at = after.station?.index ?? 0;
    const moved = at > (before.station?.index ?? 0);
    if (passed && sitting.milestone) {
      // This screen is the celebration: don't repeat it as a note.
      markSeen([
        `milestone:${sitting.milestone.id}`,
        ...data.stations.slice(1, at + 1).map((s) => `station:${s.id}`),
      ]);
    }
    const reviewed = data.stations.findIndex(
      (s) => s.id === sitting.milestone?.of,
    );
    const following =
      sitting.milestone?.kind === "station"
        ? (data.stations[reviewed + 1] ?? null)
        : null;
    setPhase({
      name: "result",
      sitting,
      result: {
        ...res,
        passed,
        opened: passed && moved ? data.stations[at] : null,
        ahead:
          passed && !moved && following && after.station?.next === following
            ? { station: following, toNext: after.station.toNext }
            : null,
        next: after.canReview ? (after.pending[0] ?? null) : null,
        moreDue: dueAt(storeNow()).length,
      },
    });
  }

  if (!j || (unmatched && !review))
    return (
      <div className="mt-10 min-h-dvh">
        <FlowSkeleton label="your cards" />
      </div>
    );

  const kicker = (s: Sitting) =>
    s.milestone ? milestoneReason(s.milestone, data) : "Questions due today";

  if (phase.name === "item") {
    const item = phase.sitting.items[phase.index];
    return (
      <ItemStep
        key={`${phase.sitting.items[0].key}#${phase.index}`}
        reason={kicker(phase.sitting)}
        item={item}
        about={about(item)}
        number={phase.index + 1}
        total={phase.sitting.items.length}
        bookOf={(it) => it.book ?? faces.find((f) => f.idea === it.idea)?.book}
        onAnswer={(choice) =>
          setPhase({
            ...phase,
            picked: { ...phase.picked, [item.key]: choice },
          })
        }
        onNext={() =>
          phase.index + 1 < phase.sitting.items.length
            ? setPhase({ ...phase, index: phase.index + 1 })
            : finish(phase.sitting, phase.picked)
        }
      />
    );
  }

  if (phase.name === "result")
    return (
      <ResultStep
        key={`${phase.sitting.milestone?.id}#${phase.result.total}#${phase.sitting.items[0].key}`}
        data={data}
        reason={kicker(phase.sitting)}
        sitting={phase.sitting}
        result={phase.result}
        faces={faces}
        standing={new Map(j.cards.map((c) => [c.idea, c]))}
        onRetry={() => start(plan(phase.sitting.milestone))}
        onNext={(m) => start(plan(m))}
        onMore={() => start(plan(null))}
      />
    );

  const milestone = j.canReview
    ? (j.pending.find((m) => m.id === wanted) ?? j.pending[0] ?? null)
    : null;
  const sitting = plan(milestone, { progress: j.progress, today: j.today });

  if (sitting) {
    const due = sitting.items.filter((i) => i.why === "due");
    const weak = sitting.items.filter((i) => i.why !== "due");
    const n = sitting.items.length;
    const what = `${numberWord(n)} ${n === 1 ? "question" : "questions"} you've answered before`;
    // a sitting holds eight at most; the rest wait for the next one
    const allDue = dueAt({ progress: j.progress, today: j.today }).length;
    const later = allDue - due.length;
    return (
      <Intro
        overline="Ready for you"
        title={
          milestone
            ? milestoneReason(milestone, data)
            : `${numberWord(allDue)} ${allDue === 1 ? "question is" : "questions are"} due`
        }
      >
        <p>
          {due.length && weak.length
            ? `${what}: the ones due today first, then your weakest cards.`
            : due.length
              ? `${what}, back on the day they're due.`
              : `${what}, from your weakest cards.`}
          {later > 0 &&
            ` The other ${later === 1 ? "one comes" : `${numberWord(later).toLowerCase()} come`} after these.`}
        </p>
        {due.length > 0 && (
          <ReviewList
            icon={Clock}
            heading="Due today"
            start={1}
            rows={due.map((item) => {
              const a = about(item);
              const last = item.quiz
                ? j.progress.answers
                    .filter(
                      (x) => x.quiz === item.quiz!.quiz && x.q === item.quiz!.q,
                    )
                    .at(-1)
                : undefined;
              return {
                key: item.key,
                ...a,
                detail: last
                  ? `${a.bookTitle} · ${last.correct ? "remembered" : "not quite"} ${onDay(last.day, j.today)}`
                  : a.bookTitle,
              };
            })}
          />
        )}
        {weak.length > 0 && (
          <ReviewList
            icon={ChartNoAxesColumn}
            heading="Your weakest cards"
            start={due.length + 1}
            rows={weak.map((item) => {
              const a = about(item);
              return { key: item.key, ...a, detail: a.bookTitle };
            })}
          />
        )}
        <p className="mt-6 text-ink-muted">
          Nothing rides on it: your level is yours already. Each answer shows
          why, and the ones that don&apos;t come to mind yet come back another
          day.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button onClick={() => start(sitting)}>Begin the review</Button>
          <Link
            href="/journey"
            className="font-ui text-sm underline underline-offset-4"
          >
            Back to My Journey
          </Link>
        </div>
      </Intro>
    );
  }

  const pending = j.pending.find((m) => m.id === wanted) ?? j.pending[0];
  if (!pending || j.canReview)
    return (
      <Intro
        overline="Review"
        title="No review is waiting"
        art={<PortraitPlaceholder size={96} kind="place" variant="medallion" />}
      >
        <p>
          A review is ready when a question you missed comes round again, when
          you reach a new level, for every ten cards you collect, and when you
          collect every card in a book. Keep reading and the next one will come
          along.
        </p>
        <ButtonLink href="/journey" className="mt-6">
          Back to My Journey
        </ButtonLink>
      </Intro>
    );

  const have = new Set(j.cards.map((c) => c.idea));
  const read = new Set(j.progress.reads.map((r) => r.idea));
  const waiting = faces
    .filter((f) => read.has(f.idea) && !have.has(f.idea))
    .slice(0, 6);
  return (
    <Intro overline="Review" title={milestoneReason(pending, data)}>
      <p>
        A review draws on the cards you&apos;ve collected, so it opens once you
        have {MIN_CARDS_FOR_REVIEW}.{" "}
        {j.collectedCount === 0
          ? "You collect a card by answering the questions at the end of its key idea."
          : j.collectedCount === 1
            ? "You have your first already."
            : `You have ${j.collectedCount} already.`}
      </p>
      {waiting.length > 0 ? (
        <>
          <p className="mt-4">
            These ideas you&apos;ve read have cards ready to collect:
          </p>
          <ul className="mt-3 space-y-2">
            {waiting.map((f) => (
              <li key={f.idea}>
                <Link
                  href={f.href}
                  className="font-reading text-lg underline underline-offset-4"
                >
                  {f.title}
                </Link>{" "}
                <span className="font-ui text-sm text-ink-muted">
                  {f.bookTitle}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <ButtonLink href="/read" className="mt-6">
          Find an idea to read
        </ButtonLink>
      )}
    </Intro>
  );
}

function Intro({
  overline,
  title,
  art,
  children,
}: {
  overline: string;
  title: string;
  /** A picture above the kicker, for a page that is otherwise words alone. */
  art?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby="review-title" className="mt-8 max-w-2xl">
      {art && <div className="mb-5">{art}</div>}
      <p className="type-kicker text-ink">{overline}</p>
      <h1 id="review-title" className="mt-1 type-headline-l">
        {title}
      </h1>
      <div className="mt-4 font-ui text-base leading-relaxed">{children}</div>
    </section>
  );
}

/** A card's art in a small round frame, or a quiet stand-in without one. */
function Medallion({ src }: { src?: string }) {
  return (
    <span
      aria-hidden
      data-standin={src ? undefined : "icon"}
      data-standin-for={src ? undefined : "review card"}
      className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-rule-strong bg-surface text-ink-muted"
    >
      {src ? (
        <Image src={src} alt="" fill sizes="44px" className="object-cover" />
      ) : (
        <Layers className="size-5" strokeWidth={1.5} />
      )}
    </span>
  );
}

/** One group of the sitting's rows: numbered, each with its card and why. */
function ReviewList({
  icon: Icon,
  heading,
  start,
  rows,
}: {
  icon: LucideIcon;
  heading: string;
  start: number;
  rows: Array<About & { key: string; detail: string }>;
}) {
  return (
    <section className="mt-6">
      <h2 className="flex items-center gap-2 type-kicker text-ink">
        <Icon aria-hidden className="size-4" strokeWidth={1.75} />
        {heading}
      </h2>
      <ol start={start} className={cn(CARD, "mt-2 divide-y divide-rule p-0")}>
        {rows.map((r, i) => (
          <li
            key={r.key}
            className="flex min-h-16 items-center gap-4 px-5 py-3 sm:px-6"
          >
            <span className="w-4 shrink-0 text-right font-ui text-sm text-ink-muted tabular-nums">
              {start + i}
            </span>
            <Medallion src={r.src} />
            <span className="min-w-0 flex-1">
              <span className="block font-reading text-lg leading-tight">
                {r.title}
              </span>
              <span className="mt-0.5 block font-ui text-sm text-ink-muted">
                {r.detail}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- one item ---------- */

const ASK = {
  verse: "Which card is this verse from?",
  summary: "Which verse goes with this card?",
  question: null,
} as const;

/** Where Look it up opens: the chapter the item names in its book, if any. */
function lookupAt(item: ReviewItem, book: string | undefined) {
  const name = BOOKS.find((b) => bookSlug(b) === book)?.name;
  const m = name
    ? new RegExp(`${name} (\\d+)(?::|\\b)`).exec(
        `${item.promptRef ?? ""} ${item.prompt} ${item.explanation}`,
      )
    : null;
  return { book, chapter: m ? Number(m[1]) : 1 };
}

function ItemStep({
  reason,
  item,
  about,
  number,
  total,
  bookOf,
  onAnswer,
  onNext,
}: {
  reason: string;
  item: ReviewItem;
  about: About;
  number: number;
  total: number;
  bookOf: (item: ReviewItem) => string | undefined;
  onAnswer: (choice: number) => void;
  onNext: () => void;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const answered = picked !== null;
  const correct = picked === item.answer;
  const ask = ASK[item.kind];

  // A new item takes focus, so keyboard and screen-reader users start at its question.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  function choose(i: number) {
    if (answered) return;
    setPicked(i);
    onAnswer(i);
    const book = bookOf(item);
    if (item.quiz && book)
      recordQuizAnswer({
        quiz: item.quiz.quiz,
        q: item.quiz.q,
        book,
        ...(item.idea && { idea: item.idea }),
        choice: i,
        correct: i === item.answer,
      });
    requestAnimationFrame(() => feedback.current?.focus());
  }

  const stateOf = (i: number): ChoiceState => {
    if (!answered) return "idle";
    if (i === picked) return correct ? "correct" : "incorrect";
    if (i === item.answer) return "revealed";
    return "idle";
  };

  return (
    <section aria-labelledby="item-prompt" className="mt-8 max-w-2xl">
      <p className="type-kicker text-ink">
        {reason} · Question {number} of {total}
      </p>
      <ProgressBar
        value={number - 1 + (answered ? 1 : 0)}
        max={total}
        label="Review progress"
        size="sm"
        className="mt-2"
      />

      <div className="mt-4 flex items-center gap-3">
        <Medallion src={about.src} />
        <p className="min-w-0 flex-1 font-ui text-sm text-ink-muted">
          {item.why === "due"
            ? "Due today, from "
            : "From your weakest cards: "}
          <span className="font-reading text-base text-ink">{about.title}</span>
        </p>
        <LookItUp {...lookupAt(item, bookOf(item))} />
      </div>

      <div className={cn(PANEL_RAISED, "mt-2 p-5 sm:p-6")}>
        <h1
          ref={heading}
          id="item-prompt"
          tabIndex={-1}
          className="outline-none"
        >
          {ask ? (
            <span className="block font-ui text-base font-medium">{ask}</span>
          ) : (
            <span className="block font-ui text-base leading-snug font-medium">
              {item.prompt}
            </span>
          )}
        </h1>
        {item.kind === "verse" && (
          <figure className="relative mt-5 border-b border-rule pt-5 pb-3 pl-5">
            <VerseRule />
            <blockquote
              lang="en"
              className="read-scripture text-read-0 leading-read text-ink italic"
            >
              <p>
                <SpeechText text={item.prompt} segments={item.promptSegments} />
              </p>
            </blockquote>
            {item.promptRef && (
              <figcaption className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-ui text-xs text-ink-muted">
                <cite className="font-semibold text-ink not-italic">
                  {item.promptRef}
                </cite>
                <VerseLink
                  reference={item.promptRef.replace(/ \(\w+\)$/, "")}
                />
              </figcaption>
            )}
          </figure>
        )}
        {item.kind === "summary" && (
          <p className="mt-4 border-y border-rule py-3 pl-5 font-reading text-lg leading-relaxed">
            {item.prompt}
          </p>
        )}

        <ul className="mt-5 space-y-2" aria-labelledby="item-prompt">
          {item.choices.map((c, i) => (
            <li key={i}>
              <button
                type="button"
                disabled={answered}
                onClick={() => choose(i)}
                className="block w-full cursor-pointer rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-default"
              >
                <QuizChoice label={c} letter={LETTERS[i]} state={stateOf(i)} />
              </button>
            </li>
          ))}
        </ul>

        <div
          ref={feedback}
          tabIndex={-1}
          aria-live="polite"
          className="outline-none"
        >
          {answered && (
            <div className="mt-4 border-t border-rule pt-4 font-ui">
              <p className="text-sm font-semibold">
                {correct ? "That's right." : "Not quite."}
              </p>
              <p className="mt-1 text-[0.9375rem] leading-relaxed">
                {item.explanation}
              </p>
              {!correct && item.quiz && (
                <p className="mt-2 text-sm text-ink-muted">
                  This one comes back tomorrow.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {answered && (
        <div className="mt-5 flex justify-end">
          <Button onClick={onNext}>
            {number < total ? "Next question" : "See how you did"}
          </Button>
        </div>
      )}
    </section>
  );
}

/* ---------- the result ---------- */

function ResultStep({
  data,
  reason,
  sitting,
  result,
  faces,
  standing,
  onRetry,
  onNext,
  onMore,
}: {
  data: JourneyData;
  reason: string;
  sitting: Sitting;
  result: Result;
  faces: CardFaceView[];
  standing: Map<string, { strength: number; practice: boolean }>;
  onRetry: () => void;
  onNext: (m: OpenMilestone) => void;
  onMore: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    heading.current?.focus();
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setRevealed(true)),
    );
    return () => cancelAnimationFrame(raf);
  }, []);

  const score = `You got ${result.right} of ${result.total}.`;

  // the questions due today alone: nothing to pass, the misses come back
  if (!result.passed && sitting.milestone) {
    const missed = result.missed
      .map((id) => faces.find((f) => f.idea === id))
      .filter((f): f is CardFaceView => !!f);
    const bookMissed = result.missedBook;
    const all = missed.length + bookMissed.length;
    return (
      <section aria-labelledby="result-title" className="mt-8">
        <div className="max-w-2xl">
          <p className="type-kicker text-ink">{reason}</p>
          <h1
            ref={heading}
            id="result-title"
            tabIndex={-1}
            className="mt-1 type-headline-l outline-none"
          >
            Let&apos;s go over these once more
          </h1>
          <p className="mt-4 font-ui text-base leading-relaxed" role="status">
            {score} Here is what&apos;s behind the {all === 1 ? "one" : "ones"}{" "}
            that didn&apos;t come to mind yet. Read {all === 1 ? "it" : "them"}{" "}
            over, then try a fresh set whenever you&apos;re ready.
          </p>
        </div>
        {missed.length > 0 && (
          <ul className="mt-6 grid grid-cols-[repeat(auto-fill,240px)] justify-center gap-x-6 gap-y-8 sm:justify-start">
            {missed.map((f) => {
              const c = standing.get(f.idea);
              return (
                <li key={f.idea}>
                  <CollectibleCard
                    face={displayFace(f)}
                    collected={!!c}
                    strength={c?.strength}
                    practice={c?.practice}
                    heading="h2"
                  />
                </li>
              );
            })}
          </ul>
        )}
        {bookMissed.length > 0 && (
          <ul className="mt-6 max-w-2xl space-y-3">
            {bookMissed.map((i) => (
              <li key={i.key} className={cn(PANEL_RAISED, "p-4 font-ui")}>
                <p className="text-sm font-medium">{i.prompt}</p>
                <p className="mt-1 text-sm">
                  The answer: {i.choices[i.answer]}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  {i.explanation}
                </p>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Button onClick={onRetry}>Try a fresh set</Button>
          <Link
            href="/journey"
            className="font-ui text-sm underline underline-offset-4"
          >
            Back to My Journey
          </Link>
        </div>
      </section>
    );
  }

  const station = result.opened;
  return (
    <section aria-labelledby="result-title" className="mt-8 max-w-2xl">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        {station && (
          <span className="shrink-0 self-center">
            {station.portrait ? (
              <Portrait
                id={station.portrait}
                size={112}
                variant="medallion"
                locked={!revealed}
                alt=""
              />
            ) : (
              <PortraitPlaceholder
                size={112}
                kind="place"
                variant="medallion"
              />
            )}
          </span>
        )}
        <div>
          <p className="type-kicker text-ink">{reason}</p>
          <h1
            ref={heading}
            id="result-title"
            tabIndex={-1}
            className="mt-1 type-headline-l outline-none"
          >
            Review complete
          </h1>
          <div className="mt-3 font-ui text-base leading-relaxed" role="status">
            <p>
              {score}{" "}
              {result.right === result.total
                ? "Every one right."
                : result.passed
                  ? "Well remembered."
                  : ""}
            </p>
            <p className="mt-2">
              {result.right < result.total
                ? "The ones that didn't come to mind yet come back tomorrow."
                : "Your cards are stronger for it."}
            </p>
          </div>
        </div>
      </div>
      <div className={cn("mt-8 flex flex-wrap items-center gap-4")}>
        {result.next ? (
          <>
            <p className="w-full font-ui text-sm text-ink-muted">
              Another review is waiting: {milestoneReason(result.next, data)}.
            </p>
            <Button onClick={() => onNext(result.next!)}>
              Start the next review
            </Button>
            <Link
              href="/journey"
              className="font-ui text-sm underline underline-offset-4"
            >
              Back to My Journey
            </Link>
          </>
        ) : result.moreDue > 0 ? (
          <>
            <p className="w-full font-ui text-sm text-ink-muted">
              {numberWord(result.moreDue)}{" "}
              {result.moreDue === 1 ? "more question is" : "more questions are"}{" "}
              due today.
            </p>
            <Button onClick={onMore}>
              {result.moreDue === 1 ? "Answer it" : "Answer the next ones"}
            </Button>
            <Link
              href="/journey"
              className="font-ui text-sm underline underline-offset-4"
            >
              Back to My Journey
            </Link>
          </>
        ) : (
          <>
            <ButtonLink href="/journey">Back to My Journey</ButtonLink>
            <ButtonLink href="/read" variant="secondary">
              Keep reading
            </ButtonLink>
          </>
        )}
      </div>
    </section>
  );
}
