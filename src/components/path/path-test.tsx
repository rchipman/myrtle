"use client";
import Link from "@/components/myrtle/link";
import { Check } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/myrtle/button";
import { QuestionCard, type QuizView } from "@/components/progress/quiz";
import { TIER_LABEL, TIERS, type BookmarkTier } from "@/lib/progress/chapters";
import { TestTally, TierStanding } from "@/components/progress/test-parts";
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
import { fullArcs } from "@/components/passport/path-arcs";
import { PassportCelebration } from "@/components/progress/passport-celebration";
import { FlowSkeleton } from "@/components/myrtle/skeletons";

const SEAL_LINE: Record<BookmarkTier, string> = {
  bronze: "You passed the path test.",
  silver: "A better score on the path test.",
  gold: "Every answer on the path test right.",
};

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
      items: Item[];
      results: boolean[];
      standing: PathTestStanding;
      /** The tier was raised by this sitting. */
      raised: boolean;
    };

const rank = (t: BookmarkTier | null) =>
  t ? TIERS.length - TIERS.findIndex((x) => x.tier === t) : 0;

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
  const [partyDone, setPartyDone] = useState(false);
  const back = pathHref(path.id);

  function start() {
    setPartyDone(false);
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
    const before = pathTestStanding(getProgress(), path).tier;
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
    const standing = pathTestStanding(getProgress(), path);
    setPhase({
      name: "result",
      items,
      results: items.map((_, i) => !!right[i]),
      standing,
      raised: rank(standing.tier) > rank(before),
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
      <section aria-label={`${path.title} test`} className="mt-8 max-w-2xl">
        <p className="type-kicker text-ink">
          {path.title} test · Question {phase.index + 1} of {n}
        </p>
        <TestTally
          className="mt-3"
          results={phase.items.map((_, i) => phase.right[i])}
          current={phase.index}
        />
        <p className="mt-6 type-ui-caption text-ink-muted">
          From step {item.step}: {path.sessions[item.step - 1]?.title}
        </p>
        <QuestionCard
          key={phase.index}
          className="mt-2"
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

  if (phase.name === "result") {
    const tier = phase.standing.tier;
    const arcs = fullArcs(path.id);
    return (
      <>
        <Result
          path={path}
          back={back}
          items={phase.items}
          results={phase.results}
          standing={phase.standing}
          raised={phase.raised}
          onRetry={start}
        />
        {/* A seal won or bettered plays the passport's celebration, its
            seal set on the last page (Rob, 2026-12-13). After the result so
            the celebration, not the heading, takes focus. */}
        {phase.raised && tier && arcs && !partyDone && (
          <PassportCelebration
            id={path.id}
            title={path.title}
            arcs={arcs}
            to={tier}
            caption={{
              title: `A ${tier} seal for ${path.title}`,
              line: SEAL_LINE[tier],
            }}
            onClose={() => setPartyDone(true)}
          />
        )}
      </>
    );
  }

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
        <ButtonLink href={back} className="mt-6">
          Back to {path.title}
        </ButtonLink>
      </Intro>
    );
  if (!s.open)
    return (
      <Intro title={title}>
        <p>
          The test opens once every step of the path has its gilt stamp in your
          passport: the one you earn by answering that step&rsquo;s questions.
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
      <PathStanding s={s} />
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
function PathStanding({ s, fresh }: { s: PathTestStanding; fresh?: boolean }) {
  return (
    <TierStanding
      tier={s.tier}
      fresh={fresh}
      questions={s.questions}
      questionsLabel="Card questions right"
      best={s.best}
      award="seal"
    />
  );
}

function Result({
  path,
  back,
  items,
  results,
  standing,
  raised,
  onRetry,
}: {
  path: PathInfo;
  back: string;
  items: Item[];
  results: boolean[];
  standing: PathTestStanding;
  raised: boolean;
  onRetry: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const right = results.filter(Boolean).length;
  const total = results.length;
  const passed = isPass({ right, total });
  // Every path's steps open at /path/<session>.
  const stepHref = (n: number) => `/path/${path.sessions[n - 1].id}`;
  // The questions missed, by step in the path's order.
  const missed = new Map<number, Item[]>();
  items
    .filter((_, i) => !results[i])
    .sort((a, b) => a.step - b.step)
    .forEach((x) => missed.set(x.step, [...(missed.get(x.step) ?? []), x]));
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
          Your seal for {path.title} is now{" "}
          <strong>{TIER_LABEL[standing.tier].toLowerCase()}</strong>. It sits on
          the last page of your passport.
        </p>
      )}
      <PathStanding s={standing} fresh={raised} />
      {missed.size > 0 && (
        <section aria-labelledby="again-title" className="mt-8">
          <h2 id="again-title" className="type-headline-s">
            Worth another look
          </h2>
          <ul className="mt-3 divide-y divide-rule border-y border-rule">
            {[...missed].map(([n, qs]) => (
              <li key={n} className="py-3 font-ui">
                <Link
                  href={stepHref(n)}
                  className="text-sm font-semibold underline-offset-4 hover:underline"
                >
                  Step {n}: {path.sessions[n - 1].title}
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
