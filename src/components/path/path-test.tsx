"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/myrtle/button";
import { QuestionCard, type QuizView } from "@/components/progress/quiz";
import { TIER_LABEL, TIERS } from "@/lib/progress/chapters";
import { useProgress } from "@/lib/progress/hooks";
import type { PathInfo } from "@/lib/progress/path";
import {
  drawPathTest,
  pathTestId,
  pathTestStanding,
  type PathTestStanding,
} from "@/lib/progress/path-test";
import { isPass } from "@/lib/progress/rules";
import {
  getProgress,
  markSeen,
  recordMilestoneReview,
} from "@/lib/progress/store";
import { pathHref } from "@/lib/path-href";

type Item = {
  step: number;
  idea: string;
  quiz: QuizView;
  q: QuizView["questions"][0];
};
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
      right: number;
      total: number;
      missed: number[];
      standing: PathTestStanding;
    };

const pct = (n: number) => `${Math.round(n * 100)}%`;

/**
 * The path test (lib/progress/path-test.ts): for a Scholar whose passport is
 * full, a fresh draw from the cards along the path each sitting, about two
 * per step. The best sitting with the card questions sets the seal's tier.
 * No limit and no penalty: a retake draws a fresh set.
 */
export function PathTest({
  path,
  quizzes,
}: {
  path: PathInfo;
  quizzes: Record<string, QuizView>;
}) {
  const progress = useProgress();
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const back = pathHref(path.id);

  function start() {
    const before = getProgress().milestones.filter(
      (m) => m.milestone === pathTestId(path.id),
    ).length;
    const items = drawPathTest(path, `${path.id}#${before}`).flatMap((d) => {
      const quiz = quizzes[d.quiz];
      const q = quiz?.questions.find((x) => x.id === d.q);
      return quiz && q ? [{ step: d.step, idea: d.idea, quiz, q }] : [];
    });
    setPhase({ name: "item", items, index: 0, right: {} });
  }

  function finish(items: Item[], right: Record<number, boolean>) {
    const got = items.filter((_, i) => right[i]).length;
    const res = { right: got, total: items.length };
    recordMilestoneReview({
      milestone: pathTestId(path.id),
      ...res,
      // The cards' ideas: a sitting counts toward each card's strength.
      shown: [...new Set(items.map((x) => x.idea))],
      missed: [
        ...new Set(items.filter((_, i) => !right[i]).map((x) => x.idea)),
      ],
    });
    // This screen is the celebration: don't repeat it as a note.
    if (isPass(res)) markSeen([`milestone:${pathTestId(path.id)}`]);
    setPhase({
      name: "result",
      ...res,
      missed: [
        ...new Set(items.filter((_, i) => !right[i]).map((x) => x.step)),
      ],
      standing: pathTestStanding(getProgress(), path),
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
    const done = phase.index + (answered ? 1 : 0);
    return (
      <section aria-label={`${path.title} test`} className="mt-8 max-w-2xl">
        <p className="type-kicker text-ink">
          {path.title} test · Question {phase.index + 1} of {n}
        </p>
        <div
          role="progressbar"
          aria-label="Test progress"
          aria-valuemin={0}
          aria-valuemax={n}
          aria-valuenow={done}
          className="mt-2 h-1 overflow-hidden rounded-full bg-rule"
        >
          <div
            className="h-full bg-ink transition-[width]"
            style={{ width: `${(done / n) * 100}%` }}
          />
        </div>
        <p className="mt-6 type-ui-caption text-ink-muted">
          From step {item.step}: {path.sessions[item.step - 1]?.title}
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
        path={path}
        back={back}
        right={phase.right}
        total={phase.total}
        missed={phase.missed}
        standing={phase.standing}
        onRetry={start}
      />
    );

  const s = pathTestStanding(progress, path);
  const title = `The ${path.title} test`.replace(/^The The /, "The ");
  if (!s.scholar)
    return (
      <Intro title={title}>
        <p>
          The path test is for Scholars. It asks questions from across the whole
          path, and a good score earns a seal on the last page of your passport.
          You can switch to Scholar in Settings whenever you like.
        </p>
        <ButtonLink href={back} variant="secondary" className="mt-6">
          Back to {path.title}
        </ButtonLink>
      </Intro>
    );
  if (!s.open)
    return (
      <Intro title={title}>
        <p>
          The test opens once every step of the path is stamped in your
          passport.
        </p>
        <ButtonLink href={back} className="mt-6">
          Back to {path.title}
        </ButtonLink>
      </Intro>
    );
  return (
    <Intro title={title}>
      <p>
        A fresh set of questions from across the path, about two from each step,
        drawn from the cards you collected along the way.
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

/** Where the reader stands on the seal, and what each tier asks. */
function Standing({ s }: { s: PathTestStanding }) {
  const q = s.questions;
  return (
    <div className="mt-4 rounded-xl border border-rule bg-surface p-4 text-sm">
      <p>
        Card questions right: <strong>{pct(q.right / q.total)}</strong> (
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
        Seal: <strong>{s.tier ? TIER_LABEL[s.tier] : "not yet earned"}</strong>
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
  path,
  back,
  right,
  total,
  missed,
  standing,
  onRetry,
}: {
  path: PathInfo;
  back: string;
  right: number;
  total: number;
  missed: number[];
  standing: PathTestStanding;
  onRetry: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const passed = isPass({ right, total });
  // Every path's steps open at /path/<session>.
  const stepHref = (n: number) => `/path/${path.sessions[n - 1].id}`;
  return (
    <section aria-labelledby="result-title" className="mt-8 max-w-2xl">
      <p className="type-kicker text-ink">{path.title} test</p>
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
            : "Four in five passes. Look back over the steps below, then take a fresh set whenever you're ready."}
      </p>
      <Standing s={standing} />
      {missed.length > 0 && (
        <>
          <p className="mt-5 font-ui text-sm text-ink-muted">
            Worth another look:
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {missed.map((n) => (
              <li key={n}>
                <Link
                  href={stepHref(n)}
                  className="inline-flex min-h-10 items-center rounded-pill border border-rule-strong px-4 font-ui text-sm hover:border-ink"
                >
                  {path.sessions[n - 1].title}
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
        <ButtonLink href={back} variant={passed ? "primary" : "secondary"}>
          Back to {path.title}
        </ButtonLink>
      </div>
    </section>
  );
}

function Intro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby="test-title" className="mt-8 max-w-2xl">
      <p className="type-kicker text-ink">Path test</p>
      <h1 id="test-title" className="mt-1 type-headline-l">
        {title}
      </h1>
      <div className="mt-4 font-ui text-base leading-relaxed">{children}</div>
    </section>
  );
}
