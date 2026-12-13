"use client";
import Link from "@/components/myrtle/link";
import { Check } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/myrtle/button";
import { QuestionCard, type QuizView } from "@/components/progress/quiz";
import { bibleHref } from "@/lib/bible/bible-href";
import {
  bookTestId,
  bookTestStanding,
  chapterMark,
  drawBookTest,
  TIER_LABEL,
  TIERS,
  type BookmarkTier,
  type BookTestStanding,
  type ChapterQuizRef,
} from "@/lib/progress/chapters";
import { TestTally, TierStanding } from "@/components/progress/test-parts";
import { useProgress } from "@/lib/progress/hooks";
import { bibleBookProgress, isPass, readerMode } from "@/lib/progress/rules";
import {
  getProgress,
  markSeen,
  recordMilestoneReview,
} from "@/lib/progress/store";
import { FlowSkeleton } from "@/components/myrtle/skeletons";

export type TestChapter = { chapter: number; quiz: QuizView };

type Item = { chapter: number; quiz: QuizView; q: QuizView["questions"][0] };
type Phase =
  | { name: "intro" }
  | {
      name: "item";
      items: Item[];
      index: number;
      right: Record<number, boolean>;
    }
  | {
      name: "result";
      items: Item[];
      results: boolean[];
      standing: BookTestStanding;
      /** The tier was raised by this sitting. */
      raised: boolean;
      /** The book is won (every chapter read, its reflection written), so the seal shows. */
      stamped: boolean;
    };

const rank = (t: BookmarkTier | null) =>
  t ? TIERS.length - TIERS.findIndex((x) => x.tier === t) : 0;

/**
 * The book test: a fresh draw from the chapter quizzes each sitting, spread
 * across the book, one question at a time. Each sitting is kept (milestone
 * "test:<book>"), and the best one with the chapter questions sets the
 * bookmark's tier (chapters.ts). No limit and no penalty: a retake draws a
 * fresh set.
 */
export function BookTest({
  book,
  title,
  osis,
  chapters,
}: {
  book: string;
  title: string;
  osis: string;
  chapters: TestChapter[];
}) {
  const progress = useProgress();
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const refs: ChapterQuizRef[] = chapters.map((c) => ({
    chapter: c.chapter,
    quiz: c.quiz.id,
    questions: c.quiz.questions.map((q) => q.id),
  }));

  function start() {
    const before = getProgress().milestones.filter(
      (m) => m.milestone === bookTestId(book),
    ).length;
    const items = drawBookTest(refs, `${book}#${before}`).flatMap((d) => {
      const c = chapters.find((x) => x.chapter === d.chapter)!;
      const q = c.quiz.questions.find((x) => x.id === d.q);
      return q ? [{ chapter: d.chapter, quiz: c.quiz, q }] : [];
    });
    setPhase({ name: "item", items, index: 0, right: {} });
  }

  function finish(items: Item[], right: Record<number, boolean>) {
    const got = items.filter((_, i) => right[i]).length;
    const missed = [
      ...new Set(items.filter((_, i) => !right[i]).map((x) => x.chapter)),
    ];
    const res = { right: got, total: items.length };
    const before = bookTestStanding(getProgress(), book, refs).tier;
    recordMilestoneReview({
      milestone: bookTestId(book),
      ...res,
      shown: [...new Set(items.map((x) => chapterMark(x.chapter)))],
      missed: missed.map(chapterMark),
    });
    // This screen is the celebration: don't repeat it as a note.
    if (isPass(res)) markSeen([`milestone:${bookTestId(book)}`]);
    const standing = bookTestStanding(getProgress(), book, refs);
    setPhase({
      name: "result",
      items,
      results: items.map((_, i) => !!right[i]),
      standing,
      // A seal is a Scholar's; an Explorer's sitting raises nothing to show.
      raised:
        readerMode(getProgress()) === "scholar" &&
        rank(standing.tier) > rank(before),
      stamped: (() => {
        const b = bibleBookProgress(getProgress()).find((x) => x.id === book);
        return !!b && b.have >= b.need;
      })(),
    });
  }

  if (!progress)
    return (
      <div className="mt-10 min-h-dvh">
        <FlowSkeleton label="your progress" />
      </div>
    );

  if (phase.name === "item") {
    const item = phase.items[phase.index];
    const answered = phase.index in phase.right;
    const n = phase.items.length;
    return (
      <section aria-label={`${title} test`} className="mt-8 max-w-2xl">
        <p className="type-kicker text-ink">
          {title} test · Question {phase.index + 1} of {n}
        </p>
        <TestTally
          className="mt-3"
          results={phase.items.map((_, i) => phase.right[i])}
          current={phase.index}
        />
        <p className="mt-6 type-ui-caption text-ink-muted">
          From {title} {item.chapter}
        </p>
        <QuestionCard
          key={phase.index}
          className="mt-2"
          lively
          keys
          quiz={item.quiz}
          question={item.q}
          onAnswer={(ok) =>
            setPhase({ ...phase, right: { ...phase.right, [phase.index]: ok } })
          }
        />
        {answered && (
          <div className="mt-5 flex justify-end">
            <Button
              onClick={() =>
                phase.index + 1 < n
                  ? setPhase({ ...phase, index: phase.index + 1 })
                  : finish(phase.items, phase.right)
              }
            >
              {phase.index + 1 < n ? "Next question" : "See how you did"}
            </Button>
          </div>
        )}
      </section>
    );
  }

  if (phase.name === "result")
    return (
      <Result
        title={title}
        osis={osis}
        book={book}
        items={phase.items}
        results={phase.results}
        standing={phase.standing}
        raised={phase.raised}
        stamped={phase.stamped}
        onRetry={start}
      />
    );

  const s = bookTestStanding(progress, book, refs);
  const q = s.questions;
  if (!s.open) {
    const next = refs.find((c) =>
      c.questions.some(
        (id) =>
          !progress.answers.some(
            (a) => !a.session && a.quiz === c.quiz && a.q === id,
          ),
      ),
    );
    return (
      <Intro title={`The ${title} test`}>
        <p>
          The test opens once you&apos;ve answered the questions at the end of
          every chapter. You&apos;ve answered {q.answered} of {q.total} so far.
        </p>
        {next && (
          <ButtonLink
            href={bibleHref(osis, next.chapter)}
            prefetch="auto"
            className="mt-6"
          >
            Go to {title} {next.chapter}
          </ButtonLink>
        )}
      </Intro>
    );
  }
  return (
    <Intro title={`The ${title} test`}>
      <p>
        A fresh set of questions from across {title}, drawn from the chapter
        questions you&apos;ve answered.
      </p>
      <BookStanding s={s} />
      <p className="mt-3 text-ink-muted">
        Take it as often as you like; your best score counts.
      </p>
      <Button className="mt-6" onClick={start}>
        {s.best ? "Take a fresh test" : "Begin the test"}
      </Button>
    </Intro>
  );
}

/** Where the reader stands on the seal, and what each tier asks. */
function BookStanding({ s, fresh }: { s: BookTestStanding; fresh?: boolean }) {
  return (
    <TierStanding
      tier={s.tier}
      fresh={fresh}
      questions={s.questions}
      questionsLabel="Chapter questions right"
      best={s.best}
      award="seal"
    />
  );
}

function Result({
  title,
  osis,
  book,
  items,
  results,
  standing,
  raised,
  stamped,
  onRetry,
}: {
  title: string;
  osis: string;
  book: string;
  items: Item[];
  results: boolean[];
  standing: BookTestStanding;
  raised: boolean;
  stamped: boolean;
  onRetry: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const right = results.filter(Boolean).length;
  const total = results.length;
  const passed = isPass({ right, total });
  // The questions missed, by chapter in the book's order.
  const missed = new Map<number, Item[]>();
  items
    .filter((_, i) => !results[i])
    .sort((a, b) => a.chapter - b.chapter)
    .forEach((x) =>
      missed.set(x.chapter, [...(missed.get(x.chapter) ?? []), x]),
    );
  return (
    <section aria-labelledby="result-title" className="mt-8 max-w-2xl">
      <p className="type-kicker text-ink">{title} test</p>
      <h1
        ref={heading}
        id="result-title"
        tabIndex={-1}
        className="mt-1 type-headline-l outline-none"
      >
        {passed ? "Test passed" : "Let's go over these once more"}
      </h1>
      <div className="mt-5 flex items-baseline gap-3" role="status">
        <p className="font-reading text-5xl leading-none tabular-nums">
          {right}
          <span className="text-ink-muted"> / {total}</span>
        </p>
        <p className="font-ui text-base text-ink-muted">
          {right === total
            ? "Every one right."
            : passed
              ? "Well remembered."
              : "Four in five passes."}
        </p>
      </div>
      <TestTally className="mt-4" results={results} />
      {raised && standing.tier && (
        <p className="mt-5 font-ui text-base leading-relaxed">
          Your {title} seal is now{" "}
          <strong>{TIER_LABEL[standing.tier].toLowerCase()}</strong>.{" "}
          {stamped
            ? "It sits on the first page of the book, and its diamonds on the cover."
            : `It is set in the book with its stamp, once every chapter of ${title} is read and its closing reflection written.`}
        </p>
      )}
      <BookStanding s={standing} fresh={raised} />
      {missed.size > 0 && (
        <section aria-labelledby="again-title" className="mt-8">
          <h2 id="again-title" className="type-headline-s">
            Worth another look
          </h2>
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {[...missed].map(([c, qs]) => (
              <li key={c} className="py-3 font-ui">
                <Link
                  href={bibleHref(osis, c)}
                  className="text-sm font-semibold underline-offset-4 hover:underline"
                >
                  {title} {c}
                </Link>
                {qs.map((x) => (
                  <div
                    key={x.q.id}
                    className="mt-1.5 text-[0.9375rem] leading-snug"
                  >
                    <p className="text-ink-muted">{x.q.prompt}</p>
                    <p className="mt-0.5 flex items-start gap-1.5">
                      <Check
                        aria-hidden
                        className="mt-0.5 size-4 shrink-0"
                        strokeWidth={2.5}
                      />
                      <span>
                        <span className="sr-only">Answer: </span>
                        {x.q.choices[x.q.answer]}
                      </span>
                    </p>
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button onClick={onRetry} variant={passed ? "secondary" : "primary"}>
          Take a fresh test
        </Button>
        <ButtonLink
          href={`/read/${book}#test`}
          variant={passed ? "primary" : "secondary"}
        >
          Back to {title}
        </ButtonLink>
      </div>
    </section>
  );
}

function Intro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby="test-title" className="mt-8 max-w-2xl">
      <p className="type-kicker text-ink">Book test</p>
      <h1 id="test-title" className="mt-1 type-headline-l">
        {title}
      </h1>
      <div className="mt-4 font-ui text-base leading-relaxed">{children}</div>
    </section>
  );
}
