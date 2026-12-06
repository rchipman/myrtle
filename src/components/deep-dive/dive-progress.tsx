"use client";
import { Check } from "lucide-react";
import { QuoteBlock, type QuoteView } from "@/components/myrtle/quote-block";
import { useProgress } from "@/lib/progress/hooks";
import { quizScore } from "@/lib/progress/rules";
import { cn } from "@/lib/cn";

/**
 * The parts of a deep dive page that read the reader's progress: the line
 * under the title, a tick beside each finished section, and the finish panel
 * with the dive's award. Everything is derived from stored answers (the
 * latest answer to each question), so a miss can always be put right.
 */

export type DiveSectionRef = { id: string; title: string; questions: string[] };

export type DiveAwardView = {
  title: string;
  summary: string;
  meaning: string[];
  quote?: QuoteView;
};

function useScore(quiz: string, questions: string[]) {
  const progress = useProgress();
  return progress ? quizScore(progress, quiz, questions) : null;
}

/** "5 of 18 answered right", with a thin bar; nothing before the store loads. */
export function DiveProgressLine({
  quiz,
  questions,
  award,
}: {
  quiz: string;
  questions: string[];
  award: string;
}) {
  const score = useScore(quiz, questions);
  if (!score) return <p className="mt-4 h-10" aria-hidden />;
  const complete = score.correct === score.total;
  return (
    <div className="mt-4 font-ui">
      <p className="text-sm text-ink-muted">
        {complete ? (
          <>
            Every question right. You earned{" "}
            <span className="font-semibold text-ink">{award}</span>.
          </>
        ) : score.answered === 0 ? (
          <>
            {score.total} questions along the way. Get every one right to earn{" "}
            <span className="font-semibold text-ink">{award}</span>.
          </>
        ) : (
          <>
            {score.correct} of {score.total} answered right. Keep going for{" "}
            <span className="font-semibold text-ink">{award}</span>.
          </>
        )}
      </p>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-rule"
        role="progressbar"
        aria-label="Deep dive progress"
        aria-valuemin={0}
        aria-valuemax={score.total}
        aria-valuenow={score.correct}
      >
        <div
          className="h-full rounded-full bg-ink transition-[width]"
          style={{ width: `${(score.correct / score.total) * 100}%` }}
        />
      </div>
    </div>
  );
}

/** A tick once every question in a section is right. */
export function SectionTick({
  quiz,
  questions,
  className,
}: {
  quiz: string;
  questions: string[];
  className?: string;
}) {
  const score = useScore(quiz, questions);
  if (!score || score.correct < score.total) return null;
  return (
    <Check
      aria-label="Done"
      role="img"
      className={cn("size-4 shrink-0 text-ink", className)}
    />
  );
}

/** The end of the dive: the award, earned or still ahead, and what is left. */
export function DiveFinish({
  quiz,
  sections,
  award,
}: {
  quiz: string;
  sections: DiveSectionRef[];
  award: DiveAwardView;
}) {
  const progress = useProgress();
  const all = sections.flatMap((s) => s.questions);
  const score = progress ? quizScore(progress, quiz, all) : null;
  const complete = score !== null && score.correct === score.total;
  const left = sections
    .map((s) => ({
      ...s,
      score: progress ? quizScore(progress, quiz, s.questions) : null,
    }))
    .filter((s) => !s.score || s.score.correct < s.score.total);

  return (
    <section
      aria-labelledby="dive-finish"
      className="rounded-xl border border-rule-strong bg-surface-raised p-6"
    >
      <p className="type-ui-overline text-ink-muted">
        {complete ? "Award earned" : "The award for going deeper"}
      </p>
      <h2 id="dive-finish" className="mt-1 type-headline-s">
        {award.title}
      </h2>
      <p className="mt-1 font-ui text-[0.9375rem] text-ink-muted">
        {award.summary}
      </p>

      {complete ? (
        <div className="mt-4 space-y-4">
          {award.meaning.map((m, i) => (
            <p key={i} className="font-read text-lg leading-relaxed">
              {m}
            </p>
          ))}
          {award.quote && <QuoteBlock quote={award.quote} />}
          <p className="font-ui text-sm text-ink-muted">
            It is on your Journey page with your other awards.
          </p>
        </div>
      ) : (
        score && (
          <div className="mt-4 font-ui">
            <p className="text-base">
              {score.answered === 0
                ? "Work through the checks above. Each section ends with a few questions."
                : `${score.total - score.correct} to go. A miss is fine: answer it again and the latest answer counts.`}
            </p>
            {score.answered > 0 && left.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm">
                {left.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                    >
                      {s.title}
                    </a>
                    <span className="text-ink-muted">
                      {" "}
                      · {s.score ? s.score.correct : 0} of {s.questions.length}{" "}
                      right
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      )}
    </section>
  );
}
