"use client";
import { VerseLink, VerseRule } from "@/components/myrtle/verse-rule";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { BOOKS, bookSlug } from "@/lib/bible/books";
import { LookItUp } from "@/components/progress/look-it-up";

const noSubscribe = () => () => {};
import { Button, ButtonLink } from "@/components/myrtle/button";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { QuizChoice, type ChoiceState } from "@/components/myrtle/quiz-choice";
import { SpeechText } from "@/components/myrtle/speech-text";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { milestoneReason } from "@/components/progress/moments";
import { displayFace, type CardFaceView } from "@/lib/card-faces";
import type { Station } from "@/lib/content/schema";
import { localDay } from "@/lib/progress/dates";
import { useJourney, type JourneyData } from "@/lib/progress/hooks";
import {
  buildReview,
  sittingResult,
  type ReviewItem,
} from "@/lib/progress/milestone-review";
import {
  journeySummary,
  MIN_CARDS_FOR_REVIEW,
  type OpenMilestone,
} from "@/lib/progress/milestones";
import { isPass } from "@/lib/progress/rules";
import {
  getProgress,
  markSeen,
  recordMilestoneReview,
  recordQuizAnswer,
} from "@/lib/progress/store";
import { cn } from "@/lib/cn";

const LETTERS = "ABCDE";

type Sitting = { milestone: OpenMilestone; items: ReviewItem[] };

type Result = ReturnType<typeof sittingResult> & {
  passed: boolean;
  /** The station the road opened to, if passing moved the reader on. */
  opened: Station | null;
  /** The station after the reviewed one and the XP still needed, when not yet open. */
  ahead: { station: Station; toNext: number } | null;
  /** Another review still waiting after this one. */
  next: OpenMilestone | null;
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

/** The summary from the store right now (handlers run after a record, before React re-renders). */
function freshSummary(data: JourneyData) {
  return journeySummary(
    getProgress(),
    data.catalog,
    data.stations,
    data.awards,
    localDay(Date.now()),
  );
}

/**
 * The milestone review: the first waiting milestone and why it opened, then
 * one item at a time, then the result. Passing (80% or more) celebrates and
 * names what opened. Otherwise "Let's go over these once more": the cards
 * behind the missed items, then a fresh seeded set at once. No limit, no
 * cooldown, no penalty (docs/STYLE_GUIDE.md, "Feedback tone").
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

  function start(milestone: OpenMilestone) {
    const sum = freshSummary(data);
    const mine = new Set(sum.cards.map((c) => c.idea));
    const before = getProgress().milestones.filter(
      (m) => m.milestone === milestone.id,
    ).length;
    const items = buildReview({
      collected: faces.filter((f) => mine.has(f.idea)),
      all: faces,
      weakness: new Map(sum.cards.map((c) => [c.idea, c.weakness])),
      seed: `${milestone.id}#${before}`,
    });
    if (items.length === 0) return;
    setPhase({
      name: "item",
      sitting: { milestone, items },
      index: 0,
      picked: {},
    });
  }

  function finish(sitting: Sitting, picked: Record<string, number>) {
    const before = freshSummary(data);
    const res = sittingResult(sitting.items, picked);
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
    if (passed) {
      // This screen is the celebration: don't repeat it as a note.
      markSeen([
        `milestone:${sitting.milestone.id}`,
        ...data.stations.slice(1, at + 1).map((s) => `station:${s.id}`),
      ]);
    }
    const reviewed = data.stations.findIndex(
      (s) => s.id === sitting.milestone.of,
    );
    const following =
      sitting.milestone.kind === "station"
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
        next: after.pending[0] ?? null,
      },
    });
  }

  if (!j)
    return (
      <p className="mt-10 font-ui text-ink-muted" aria-busy="true">
        Loading your cards…
      </p>
    );

  if (phase.name === "item")
    return (
      <ItemStep
        key={`${phase.sitting.items[0].key}#${phase.index}`}
        reason={milestoneReason(phase.sitting.milestone, data)}
        item={phase.sitting.items[phase.index]}
        number={phase.index + 1}
        total={phase.sitting.items.length}
        bookOf={(idea) => faces.find((f) => f.idea === idea)?.book}
        onAnswer={(choice) =>
          setPhase({
            ...phase,
            picked: {
              ...phase.picked,
              [phase.sitting.items[phase.index].key]: choice,
            },
          })
        }
        onNext={() =>
          phase.index + 1 < phase.sitting.items.length
            ? setPhase({ ...phase, index: phase.index + 1 })
            : finish(phase.sitting, phase.picked)
        }
      />
    );

  if (phase.name === "result")
    return (
      <ResultStep
        key={`${phase.sitting.milestone.id}#${phase.result.total}#${phase.sitting.items[0].key}`}
        data={data}
        sitting={phase.sitting}
        result={phase.result}
        faces={faces}
        standing={new Map(j.cards.map((c) => [c.idea, c]))}
        onRetry={() => start(phase.sitting.milestone)}
        onNext={(m) => start(m)}
      />
    );

  const milestone = j.pending.find((m) => m.id === wanted) ?? j.pending[0];
  if (!milestone)
    return (
      <Intro overline="Milestone review" title="No review is waiting">
        <p>
          A review opens when you reach a new station on the road, for every ten
          cards you collect, and when you collect every card in a book. Keep
          reading and the next one will come along.
        </p>
        <ButtonLink href="/journey" className="mt-6">
          Back to My Journey
        </ButtonLink>
      </Intro>
    );

  const reason = milestoneReason(milestone, data);
  if (!j.canReview) {
    const have = new Set(j.cards.map((c) => c.idea));
    const read = new Set(j.progress.reads.map((r) => r.idea));
    const waiting = faces
      .filter((f) => read.has(f.idea) && !have.has(f.idea))
      .slice(0, 6);
    return (
      <Intro overline="Milestone review" title={reason}>
        <p>
          A review draws on the cards you&apos;ve collected, so it opens once
          you have {MIN_CARDS_FOR_REVIEW}.{" "}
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

  return (
    <Intro overline="Milestone review" title={reason}>
      <p>
        A few questions you&apos;ve answered before, asked again, from the ideas
        behind your cards.
      </p>
      <p className="mt-3 text-ink-muted">
        Nothing rides on it: your level is yours already. If some don&apos;t
        come to mind yet, you&apos;ll look over those cards together and can try
        a fresh set straight away, as often as you like.
      </p>
      <Button className="mt-6" onClick={() => start(milestone)}>
        Begin the review
      </Button>
    </Intro>
  );
}

function Intro({
  overline,
  title,
  children,
}: {
  overline: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby="review-title" className="mt-8 max-w-2xl">
      <p className="type-kicker text-ink">{overline}</p>
      <h1 id="review-title" className="mt-1 type-headline-l">
        {title}
      </h1>
      <div className="mt-4 font-ui text-base leading-relaxed">{children}</div>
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
  number,
  total,
  bookOf,
  onAnswer,
  onNext,
}: {
  reason: string;
  item: ReviewItem;
  number: number;
  total: number;
  bookOf: (idea: string) => string | undefined;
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
    const book = bookOf(item.idea);
    if (item.quiz && book)
      recordQuizAnswer({
        quiz: item.quiz.quiz,
        q: item.quiz.q,
        book,
        idea: item.idea,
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
      <div
        role="progressbar"
        aria-label="Review progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={number - 1 + (answered ? 1 : 0)}
        className="mt-2 h-1 overflow-hidden rounded-full bg-rule"
      >
        <div
          className="h-full bg-ink"
          style={{
            width: `${((number - 1 + (answered ? 1 : 0)) / total) * 100}%`,
          }}
        />
      </div>

      <div className="mt-4 flex justify-end">
        <LookItUp {...lookupAt(item, bookOf(item.idea))} />
      </div>

      <div className="mt-2 rounded-xl border border-rule bg-surface p-5 sm:p-6">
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
  sitting,
  result,
  faces,
  standing,
  onRetry,
  onNext,
}: {
  data: JourneyData;
  sitting: Sitting;
  result: Result;
  faces: CardFaceView[];
  standing: Map<string, { strength: number; practice: boolean }>;
  onRetry: () => void;
  onNext: (m: OpenMilestone) => void;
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

  const reason = milestoneReason(sitting.milestone, data);
  const score = `You got ${result.right} of ${result.total}.`;

  if (!result.passed) {
    const missed = result.missed
      .map((id) => faces.find((f) => f.idea === id))
      .filter((f): f is CardFaceView => !!f);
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
            {score} Here {missed.length === 1 ? "is the card" : "are the cards"}{" "}
            behind the ones that didn&apos;t come to mind yet. Read{" "}
            {missed.length === 1 ? "it" : "them"} over, then try a fresh set
            whenever you&apos;re ready.
          </p>
        </div>
        <ul className="mt-6 grid grid-cols-[repeat(auto-fill,240px)] justify-center gap-x-6 gap-y-8 sm:justify-start">
          {missed.map((f) => {
            const c = standing.get(f.idea);
            return (
              <li key={f.idea}>
                <CollectibleCard
                  face={displayFace(f)}
                  collected
                  strength={c?.strength}
                  practice={c?.practice}
                  heading="h2"
                />
              </li>
            );
          })}
        </ul>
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
                : "Well remembered."}
            </p>
            <p className="mt-2">Your cards are stronger for it.</p>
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
