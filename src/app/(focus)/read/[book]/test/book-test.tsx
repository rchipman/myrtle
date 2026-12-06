"use client";
import Link from "next/link";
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
  type BookTestStanding,
  type ChapterQuizRef,
} from "@/lib/progress/chapters";
import { useProgress } from "@/lib/progress/hooks";
import { isPass } from "@/lib/progress/rules";
import {
  getProgress,
  markSeen,
  recordMilestoneReview,
} from "@/lib/progress/store";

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
      right: number;
      missed: number[];
      standing: BookTestStanding;
    };

const pct = (n: number) => `${Math.round(n * 100)}%`;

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
    recordMilestoneReview({
      milestone: bookTestId(book),
      ...res,
      shown: [...new Set(items.map((x) => chapterMark(x.chapter)))],
      missed: missed.map(chapterMark),
    });
    // This screen is the celebration: don't repeat it as a note.
    if (isPass(res)) markSeen([`milestone:${bookTestId(book)}`]);
    setPhase({
      name: "result",
      items,
      right: got,
      missed,
      standing: bookTestStanding(getProgress(), book, refs),
    });
  }

  if (!progress)
    return (
      <p className="mt-10 font-ui text-ink-muted" aria-busy="true">
        Loading your progress…
      </p>
    );

  if (phase.name === "item") {
    const item = phase.items[phase.index];
    const answered = phase.index in phase.right;
    const n = phase.items.length;
    return (
      <section aria-label={`${title} test`} className="mt-8 max-w-2xl">
        <p className="type-ui-overline text-ink-muted">
          {title} test · Question {phase.index + 1} of {n}
        </p>
        <div
          role="progressbar"
          aria-label="Test progress"
          aria-valuemin={0}
          aria-valuemax={n}
          aria-valuenow={phase.index + (answered ? 1 : 0)}
          className="mt-2 h-1 overflow-hidden rounded-full bg-rule"
        >
          <div
            className="h-full bg-ink transition-[width]"
            style={{
              width: `${((phase.index + (answered ? 1 : 0)) / n) * 100}%`,
            }}
          />
        </div>
        <p className="mt-6 type-ui-caption text-ink-muted">
          From {title} {item.chapter}
        </p>
        <QuestionCard
          key={phase.index}
          className="mt-2"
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
        right={phase.right}
        total={phase.items.length}
        missed={phase.missed}
        standing={phase.standing}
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
          <ButtonLink href={bibleHref(osis, next.chapter)} className="mt-6">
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
      <Standing s={s} />
      <p className="mt-3 text-ink-muted">
        Take it as often as you like; your best score counts.
      </p>
      <Button className="mt-6" onClick={start}>
        {s.best ? "Take a fresh test" : "Begin the test"}
      </Button>
    </Intro>
  );
}

/** Where the reader stands on the bookmark, and what each tier asks. */
function Standing({ s }: { s: BookTestStanding }) {
  const q = s.questions;
  return (
    <div className="mt-4 rounded-xl border border-rule bg-surface p-4 text-sm">
      <p>
        Chapter questions right: <strong>{pct(q.right / q.total)}</strong> (
        {q.right} of {q.total})
      </p>
      <p className="mt-1">
        Best test:{" "}
        <strong>
          {s.best
            ? `${pct(s.best.share)} (${s.best.right} of ${s.best.total})`
            : "not taken yet"}
        </strong>
      </p>
      <p className="mt-1">
        Bookmark:{" "}
        <strong>{s.tier ? `${TIER_LABEL[s.tier]}` : "not yet earned"}</strong>
      </p>
      <p className="mt-2 text-ink-muted">
        Both at{" "}
        {TIERS.map(
          (t) => `${pct(t.share)} for ${TIER_LABEL[t.tier].toLowerCase()}`,
        )
          .reverse()
          .join(", ")}
        .
      </p>
    </div>
  );
}

function Result({
  title,
  osis,
  book,
  right,
  total,
  missed,
  standing,
  onRetry,
}: {
  title: string;
  osis: string;
  book: string;
  right: number;
  total: number;
  missed: number[];
  standing: BookTestStanding;
  onRetry: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const passed = isPass({ right, total });
  return (
    <section aria-labelledby="result-title" className="mt-8 max-w-2xl">
      <p className="type-ui-overline text-ink-muted">{title} test</p>
      <h1
        ref={heading}
        id="result-title"
        tabIndex={-1}
        className="mt-1 type-headline-l outline-none"
      >
        {passed ? "Test passed" : "Let's go over these once more"}
      </h1>
      <p className="mt-4 font-ui text-base leading-relaxed" role="status">
        You got {right} of {total}.{" "}
        {right === total
          ? "Every one right."
          : passed
            ? "Well remembered."
            : "Four in five passes. Read back over the chapters below, then take a fresh set whenever you're ready."}
      </p>
      <Standing s={standing} />
      {missed.length > 0 && (
        <>
          <p className="mt-5 font-ui text-sm text-ink-muted">
            Worth another look:
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {missed.map((c) => (
              <li key={c}>
                <Link
                  href={bibleHref(osis, c)}
                  className="inline-flex min-h-10 items-center rounded-pill border border-rule-strong px-4 font-ui text-sm hover:border-ink"
                >
                  {title} {c}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button onClick={onRetry} variant={passed ? "secondary" : "primary"}>
          Take a fresh test
        </Button>
        <ButtonLink
          href={`/read/${book}/open#dive-in`}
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
      <p className="type-ui-overline text-ink-muted">Book test</p>
      <h1 id="test-title" className="mt-1 type-headline-l">
        {title}
      </h1>
      <div className="mt-4 font-ui text-base leading-relaxed">{children}</div>
    </section>
  );
}
