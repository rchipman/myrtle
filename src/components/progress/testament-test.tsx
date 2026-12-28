"use client";
import { useState } from "react";
import type { TestamentChapterQuiz } from "@/app/api/journey/tests/[testament]/route";
import { Button, ButtonLink } from "@/components/myrtle/button";
import { FlowSkeleton } from "@/components/myrtle/skeletons";
import { TierStanding } from "@/components/progress/test-parts";
import {
  TestIntro,
  TestResult,
  TestSitting,
  type TestItem,
} from "@/components/progress/test-sitting";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOKS, bookSlug, type Testament } from "@/lib/bible/books";
import {
  TIER_LABEL,
  tierRank,
  type BookmarkTier,
} from "@/lib/progress/chapters";
import { useJourney, useJourneyData } from "@/lib/progress/hooks";
import { isPass } from "@/lib/progress/rules";
import {
  getProgress,
  markSeen,
  recordMilestoneReview,
} from "@/lib/progress/store";
import {
  drawTestamentTest,
  TESTAMENT_NAME,
  TESTAMENT_SLUG,
  TESTAMENT_TEST_SIZE,
  testamentTestId,
  type TestamentTestStanding,
} from "@/lib/progress/testament-test";

const AWARDS = "/journey/awards";

type Item = TestItem & { book: string; chapter: number };
type Phase =
  | { name: "intro" }
  | { name: "item"; items: Item[]; before: BookmarkTier | null }
  | {
      name: "result";
      items: Item[];
      results: boolean[];
      /** The tier as it stood when the sitting began: each answer counts as it is given. */
      before: BookmarkTier | null;
    };

const bookOf = (slug: string) => BOOKS.find((b) => bookSlug(b) === slug)!;
const place = ({ book, chapter }: Item) => ({
  href: bibleHref(bookOf(book).osis, chapter),
  label: `${bookOf(book).name} ${chapter}`,
});

/**
 * A testament's test (lib/progress/testament-test.ts): for a Scholar with a
 * seal on every book of it, a fresh draw of 25 from its chapter quizzes each
 * sitting. The best sitting with the chapter questions sets the testament's
 * Scholar tier. No limit and no penalty: a retake draws a fresh set.
 */
export function TestamentTest({ testament }: { testament: Testament }) {
  const j = useJourney(useJourneyData());
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const [fetching, setFetching] = useState<"no" | "yes" | "failed">("no");
  const id = testamentTestId(testament);
  const testamentName = TESTAMENT_NAME[testament];
  const name = `${testamentName} test`;

  async function start(before: BookmarkTier | null) {
    if (fetching === "yes") return;
    setFetching("yes");
    try {
      const r = await fetch(`/api/journey/tests/${TESTAMENT_SLUG[testament]}`);
      if (!r.ok) throw new Error(`${r.status}`);
      const chapters = (await r.json()) as TestamentChapterQuiz[];
      const sat = getProgress().milestones.filter((m) => m.milestone === id);
      const quizzes = new Map(chapters.map((c) => [c.quiz.id, c.quiz]));
      const items = drawTestamentTest(
        chapters.map(({ book, chapter, quiz }) => ({
          book,
          chapter,
          quiz: quiz.id,
          questions: quiz.questions.map((q) => q.id),
        })),
        `${testament}#${sat.length}`,
      ).map((d) => {
        const quiz = quizzes.get(d.quiz)!;
        return { ...d, quiz, q: quiz.questions.find((x) => x.id === d.q)! };
      });
      setPhase({ name: "item", items, before });
      setFetching("no");
    } catch {
      setPhase({ name: "intro" });
      setFetching("failed");
    }
  }

  if (!j)
    return (
      <div className="mt-10 min-h-dvh">
        <FlowSkeleton label="your progress" />
      </div>
    );
  const s = j.facts.testamentTests![testament];

  function finish(
    items: Item[],
    results: boolean[],
    before: BookmarkTier | null,
  ) {
    const res = { right: results.filter(Boolean).length, total: items.length };
    const quizzes = (xs: Item[]) => [...new Set(xs.map((x) => x.quiz.id))];
    recordMilestoneReview({
      milestone: id,
      ...res,
      shown: quizzes(items),
      missed: quizzes(items.filter((_, i) => !results[i])),
    });
    // This screen is the celebration: don't repeat it as a note.
    if (isPass(res)) markSeen([`milestone:${id}`]);
    setPhase({ name: "result", items, results, before });
  }

  if (phase.name === "item")
    return (
      <TestSitting
        name={name}
        items={phase.items}
        from={(x) => place(x).label}
        onDone={(results) => finish(phase.items, results, phase.before)}
      />
    );

  if (phase.name === "result") {
    const raised = tierRank(s.tier) > tierRank(phase.before);
    return (
      <TestResult
        name={name}
        items={phase.items}
        results={phase.results}
        place={place}
        back={{ href: AWARDS, label: "Back to your awards" }}
        onRetry={() => start(s.tier)}
        busy={fetching === "yes"}
      >
        {raised && s.tier && (
          <p className="mt-5 font-ui text-base leading-relaxed">
            Your {testamentName} award is now{" "}
            <strong>Scholar {TIER_LABEL[s.tier].toLowerCase()}</strong>. It sits
            with the Bible&rsquo;s other awards on your Awards page.
          </p>
        )}
        <Standing s={s} fresh={raised} />
      </TestResult>
    );
  }

  return (
    <TestIntro kind="Testament test" title={`The ${name}`}>
      {s.open ? (
        <>
          <p>
            A fresh set of {TESTAMENT_TEST_SIZE} questions from across the{" "}
            {testamentName}, first book to last, drawn from the chapter
            questions you&rsquo;ve answered.
          </p>
          <Standing s={s} />
          <p className="mt-3 text-ink-muted">
            Take it as often as you like; your best score counts.
          </p>
          <Button
            className="mt-6"
            onClick={() => start(s.tier)}
            disabled={fetching === "yes"}
          >
            {fetching === "yes"
              ? "Getting the questions…"
              : s.best
                ? "Take a fresh test"
                : "Begin the test"}
          </Button>
          <p role="status" className="mt-3 text-sm text-ink-muted empty:hidden">
            {fetching === "failed" &&
              "The questions didn’t load. Check your connection and try again."}
          </p>
        </>
      ) : s.scholar ? (
        <NotYet s={s} testamentName={testamentName} />
      ) : (
        <>
          <p>
            The testament tests are for Scholars. This one asks questions from
            across the {testamentName}, and a good score earns its Scholar
            award. You can switch to Scholar in Settings whenever you like.
          </p>
          <ButtonLink href={AWARDS} className="mt-6">
            Back to your awards
          </ButtonLink>
        </>
      )}
    </TestIntro>
  );
}

/** What opens the test, how far along the reader is, and the next book to seal. */
function NotYet({
  s: { books },
  testamentName,
}: {
  s: TestamentTestStanding;
  testamentName: string;
}) {
  return (
    <>
      <p>
        The test opens once every book of the {testamentName} has its own seal:
        every chapter read, and at least 80% on the book&rsquo;s own test.
        You&rsquo;ve sealed {books.sealed} of {books.total} so far.
      </p>
      {books.next && (
        <ButtonLink href={`/read/${books.next}#test`} className="mt-6">
          Go to {bookOf(books.next).name}
        </ButtonLink>
      )}
    </>
  );
}

/** Where the reader stands on the testament's tiers, and what each asks. */
function Standing({ s, fresh }: { s: TestamentTestStanding; fresh?: boolean }) {
  return (
    <TierStanding
      tier={s.tier}
      fresh={fresh}
      questions={s.questions}
      questionsLabel="Chapter questions right"
      best={s.best}
      award="award"
    />
  );
}
