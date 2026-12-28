"use client";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/myrtle/button";
import type { QuizView } from "@/components/progress/quiz";
import { bibleHref } from "@/lib/bible/bible-href";
import {
  bookTestId,
  bookTestStanding,
  chapterMark,
  drawBookTest,
  TIER_LABEL,
  tierRank,
  type BookmarkTier,
  type BookTestStanding,
  type ChapterQuizRef,
} from "@/lib/progress/chapters";
import { TierStanding } from "@/components/progress/test-parts";
import {
  TestIntro,
  TestResult,
  TestSitting,
  type TestItem,
} from "@/components/progress/test-sitting";
import { useProgress } from "@/lib/progress/hooks";
import { bibleBookProgress, isPass, readerMode } from "@/lib/progress/rules";
import {
  getProgress,
  markSeen,
  recordMilestoneReview,
} from "@/lib/progress/store";
import { FlowSkeleton } from "@/components/myrtle/skeletons";

export type TestChapter = { chapter: number; quiz: QuizView };

type Item = TestItem & { chapter: number };
type Phase =
  | { name: "intro" }
  /** `before`: the tier when the sitting began, as each answer counts once given. */
  | { name: "item"; items: Item[]; before: BookmarkTier | null }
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
    const sat = getProgress().milestones.filter(
      (m) => m.milestone === bookTestId(book),
    ).length;
    const items = drawBookTest(refs, `${book}#${sat}`).flatMap((d) => {
      const c = chapters.find((x) => x.chapter === d.chapter)!;
      const q = c.quiz.questions.find((x) => x.id === d.q);
      return q ? [{ chapter: d.chapter, quiz: c.quiz, q }] : [];
    });
    setPhase({
      name: "item",
      items,
      before: bookTestStanding(getProgress(), book, refs).tier,
    });
  }

  function finish(
    items: Item[],
    results: boolean[],
    before: BookmarkTier | null,
  ) {
    const got = results.filter(Boolean).length;
    const missed = [
      ...new Set(items.filter((_, i) => !results[i]).map((x) => x.chapter)),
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
    const standing = bookTestStanding(getProgress(), book, refs);
    setPhase({
      name: "result",
      items,
      results,
      standing,
      // A seal is a Scholar's; an Explorer's sitting raises nothing to show.
      raised:
        readerMode(getProgress()) === "scholar" &&
        tierRank(standing.tier) > tierRank(before),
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

  const name = `${title} test`;
  if (phase.name === "item")
    return (
      <TestSitting
        name={name}
        items={phase.items}
        from={(x) => `${title} ${x.chapter}`}
        onDone={(results) => finish(phase.items, results, phase.before)}
      />
    );

  if (phase.name === "result") {
    const { standing, raised, stamped } = phase;
    return (
      <TestResult
        name={name}
        items={phase.items}
        results={phase.results}
        place={(x) => ({
          href: bibleHref(osis, x.chapter),
          label: `${title} ${x.chapter}`,
        })}
        back={{ href: `/read/${book}#test`, label: `Back to ${title}` }}
        onRetry={start}
      >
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
      </TestResult>
    );
  }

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
      <TestIntro kind="Book test" title={`The ${title} test`}>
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
      </TestIntro>
    );
  }
  return (
    <TestIntro kind="Book test" title={`The ${title} test`}>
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
    </TestIntro>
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
