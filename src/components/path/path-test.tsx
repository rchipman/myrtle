"use client";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/myrtle/button";
import type { QuizView } from "@/components/progress/quiz";
import {
  TIER_LABEL,
  tierRank,
  type BookmarkTier,
} from "@/lib/progress/chapters";
import { TierStanding } from "@/components/progress/test-parts";
import {
  TestIntro,
  TestResult,
  TestSitting,
  type TestItem,
} from "@/components/progress/test-sitting";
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

type Item = TestItem & { step: number; idea: string };
type Phase =
  | { name: "intro" }
  /** `before`: the tier when the sitting began, as each answer counts once given. */
  | { name: "item"; items: Item[]; before: BookmarkTier | null }
  | {
      name: "result";
      items: Item[];
      results: boolean[];
      standing: PathTestStanding;
      /** The tier was raised by this sitting. */
      raised: boolean;
    };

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
    const sat = getProgress().milestones.filter(
      (m) => m.milestone === pathTestId(path.id),
    ).length;
    const items = drawPathTest(path, `${path.id}#${sat}`).flatMap((d) => {
      const quiz = quizzes[d.quiz];
      const q = quiz?.questions.find((x) => x.id === d.q);
      return quiz && q ? [{ step: d.step, idea: d.idea, quiz, q }] : [];
    });
    setPhase({
      name: "item",
      items,
      before: pathTestStanding(getProgress(), path).tier,
    });
  }

  function finish(
    items: Item[],
    results: boolean[],
    before: BookmarkTier | null,
  ) {
    const got = results.filter(Boolean).length;
    const res = { right: got, total: items.length };
    recordMilestoneReview({
      milestone: pathTestId(path.id),
      ...res,
      // The cards' ideas: a sitting counts toward each card's strength.
      shown: [...new Set(items.map((x) => x.idea))],
      missed: [
        ...new Set(items.filter((_, i) => !results[i]).map((x) => x.idea)),
      ],
    });
    // This screen is the celebration: don't repeat it as a note.
    if (isPass(res)) markSeen([`milestone:${pathTestId(path.id)}`]);
    const standing = pathTestStanding(getProgress(), path);
    setPhase({
      name: "result",
      items,
      results,
      standing,
      raised: tierRank(standing.tier) > tierRank(before),
    });
  }

  if (!progress)
    return (
      <div className="mt-10 min-h-dvh">
        <FlowSkeleton label="your progress" />
      </div>
    );

  const name = `${path.title} test`;
  const stepOf = (x: Item) => path.sessions[x.step - 1];
  if (phase.name === "item")
    return (
      <TestSitting
        name={name}
        items={phase.items}
        from={(x) => `step ${x.step}: ${stepOf(x)?.title}`}
        onDone={(results) => finish(phase.items, results, phase.before)}
      />
    );

  if (phase.name === "result") {
    const { standing, raised } = phase;
    const tier = standing.tier;
    const arcs = fullArcs(path.id);
    return (
      <>
        <TestResult
          name={name}
          items={phase.items}
          results={phase.results}
          // every path's steps open at /path/<session>
          place={(x) => ({
            href: `/path/${stepOf(x).id}`,
            label: `Step ${x.step}: ${stepOf(x).title}`,
          })}
          back={{ href: back, label: `Back to ${path.title}` }}
          onRetry={start}
        >
          {raised && tier && (
            <p className="mt-5 font-ui text-base leading-relaxed">
              Your seal for {path.title} is now{" "}
              <strong>{TIER_LABEL[tier].toLowerCase()}</strong>. It sits on the
              last page of your passport.
            </p>
          )}
          <PathStanding s={standing} fresh={raised} />
        </TestResult>
        {/* A seal won or bettered plays the passport's celebration, its
            seal set on the last page (Rob, 2026-12-13). After the result so
            the celebration, not the heading, takes focus. */}
        {raised && tier && arcs && !partyDone && (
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
      <TestIntro kind="Path test" title={title}>
        <p>
          The path test is for Scholars. It asks questions from across the whole
          path, and a good score earns a seal on the last page of your passport.
          You can switch to Scholar in Settings whenever you like.
        </p>
        <ButtonLink href={back} className="mt-6">
          Back to {path.title}
        </ButtonLink>
      </TestIntro>
    );
  if (!s.open)
    return (
      <TestIntro kind="Path test" title={title}>
        <p>
          The test opens once every step of the path has its gilt stamp in your
          passport: the one you earn by answering that step&rsquo;s questions.
        </p>
        <ButtonLink href={back} className="mt-6">
          Back to {path.title}
        </ButtonLink>
      </TestIntro>
    );
  return (
    <TestIntro kind="Path test" title={title}>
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
    </TestIntro>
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
