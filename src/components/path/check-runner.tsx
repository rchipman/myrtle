"use client";
/**
 * The Check step of a Path session, one question at a time. A miss gives a
 * nudge and another try, never the answer (questions-read-aloud, mock A);
 * the right answer brings the why and, after a miss, the verse to hold on
 * to. In a Review a question missed comes back once more at the end of the
 * step ("Let's go over this once more"), and "right first time" counts the
 * first tries. Back and Continue (session-steps) move through the questions
 * via the flow protocol in lib/flow.ts; Continue waits for the right answer
 * (no skipping), and keys 1 to 4 (or A to D) answer.
 *
 * As an idea's checkpoint on a Path (`checkpoint`), a miss doesn't come back
 * at the end, and offers the way back to the idea beside Try again; once
 * right, the whole chapter the answer comes from.
 *
 * Read aloud, the stop's own player (StopNarrator) reads each question as it
 * shows, through lib/question-reader.
 *
 * Feedback tone (docs/STYLE_GUIDE.md): "Not quite.", never "Wrong"; count
 * what is done; nothing earned is taken away.
 */
import Link from "@/components/myrtle/link";
import { use, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, BookOpen, RotateCcw } from "lucide-react";
import {
  QuestionCard,
  type QuestionView,
  type QuizView,
} from "@/components/progress/quiz";
import { cardMomentKey } from "@/components/progress/moments";
import { useFlowTarget } from "@/lib/flow";
import { markSeen } from "@/lib/progress/store";
import { QuestionVoicesContext } from "@/lib/question-reader";
import { ReadQuestionsSwitch } from "@/components/myrtle/reading-settings";
import { VerseLink, VerseRule } from "@/components/myrtle/verse-rule";
import { buttonClass } from "@/components/myrtle/button";

export type CheckItem = {
  /** questionKey(quiz, question) */
  key: string;
  quiz: Pick<QuizView, "id" | "book" | "idea">;
  question: QuestionView;
  /** Where the question comes from: the idea's title. */
  from: string;
  /** For questions from earlier sessions: the idea to look back at. */
  where?: { title: string; href: string };
  /** The idea card's verse: shown after a miss as the thing to remember. */
  verse?: { text: string; refLabel: string };
  /** The whole chapter the answer comes from, in the Bible reader. */
  chapter?: { label: string; href: string };
};

/** An idea's checkpoint: where "Back to the idea" goes. */
export type Checkpoint = {
  ideaHref: string;
  /** The idea whose card these questions earn, when it has one. */
  card?: string;
};

type Turn = CheckItem & { again: boolean };

export function CheckRunner({
  items,
  earlier,
  done,
  checkpoint,
  session,
  offerVoice,
}: {
  /** This session's questions, then any due from earlier sessions. */
  items: CheckItem[];
  /** How many of `items` (at the end) are from earlier sessions. */
  earlier: number;
  /** The session: answers here count for it, apart from the books' quizzes. */
  session: string;
  /** Shown when the last question is answered: the score and the cards. */
  done: (score: {
    right: number;
    total: number;
    restart: () => void;
  }) => ReactNode;
  checkpoint?: Checkpoint;
  /** The switch for having them read, under the first question. */
  offerVoice?: boolean;
}) {
  const [round, setRound] = useState(0);
  return (
    <Round
      key={round}
      items={items}
      earlier={earlier}
      done={done}
      checkpoint={checkpoint}
      session={session}
      offerVoice={offerVoice}
      restart={() => setRound((r) => r + 1)}
    />
  );
}

function Round({
  items,
  earlier,
  done,
  checkpoint,
  session,
  offerVoice,
  restart,
}: {
  items: CheckItem[];
  earlier: number;
  done: Parameters<typeof CheckRunner>[0]["done"];
  checkpoint?: Checkpoint;
  session: string;
  offerVoice?: boolean;
  restart: () => void;
}) {
  const voices = use(QuestionVoicesContext);
  const root = useRef<HTMLDivElement>(null);
  const slots = useRef<Array<HTMLElement | null>>([]);
  const [turns, setTurns] = useState<Turn[]>(() =>
    items.map((it) => ({ ...it, again: false })),
  );
  // Per turn, the first try: undefined = not answered, true / false = right /
  // not quite. And the turns answered right since.
  const [results, setResults] = useState<Array<boolean | undefined>>([]);
  const [solved, setSolved] = useState<boolean[]>([]);
  const [pos, setPos] = useState(0);
  const moved = useRef(false);
  const atEnd = pos >= turns.length;
  const answered = !!solved[pos];

  // First answers only: the score counts each question once.
  const firsts = turns
    .map((t, i) => (t.again ? undefined : results[i]))
    .filter((r) => r !== undefined);
  const right = firsts.filter(Boolean).length;
  const put = turns.filter((t, i) => !t.again && solved[i]).length;

  function answer(i: number, ok: boolean) {
    if (ok)
      setSolved((r) => {
        const next = [...r];
        next[i] = true;
        return next;
      });
    // The last one right earns the card, and the next step celebrates it: no
    // toast before it, over the button that leads there
    if (ok && checkpoint?.card && turns.every((_, j) => j === i || solved[j]))
      markSeen([cardMomentKey(checkpoint.card)]);
    // a second try changes nothing of the first
    if (results[i] !== undefined) return;
    setResults((r) => {
      const next = [...r];
      next[i] = ok;
      return next;
    });
    const t = turns[i];
    if (!ok && !t.again && !checkpoint)
      setTurns((ts) => [...ts, { ...t, again: true }]);
  }

  function go(dir: 1 | -1) {
    moved.current = true;
    setPos((p) => Math.max(0, Math.min(turns.length, p + dir)));
  }

  useEffect(() => {
    if (!moved.current) return;
    (atEnd ? root.current : slots.current[pos])?.focus({ preventScroll: true });
  }, [pos, atEnd]);

  useFlowTarget(root, {
    more: !atEnd,
    back: pos > 0,
    wait: !atEnd && !answered,
    label: pos === turns.length - 1 ? "See how you did" : "Next question",
    sub: atEnd ? undefined : `${pos + 1} of ${turns.length}`,
    at: Math.min(pos, turns.length - 1),
    count: turns.length,
    go,
  });

  const firstEarlier = items.length - earlier;

  return (
    <div ref={root} tabIndex={-1} className="outline-none">
      {turns.map((t, i) => (
        <section
          key={i}
          ref={(el) => {
            slots.current[i] = el;
          }}
          hidden={i !== pos}
          tabIndex={-1}
          aria-label={`Question ${i + 1} of ${turns.length}`}
          className="step-in outline-none"
        >
          {/* At a checkpoint the step's heading already names the idea. */}
          {!checkpoint && (
            <p className="mb-(--space-2) type-kicker text-ink">
              {t.again
                ? "Once more"
                : i >= firstEarlier
                  ? "From an earlier step"
                  : t.from}
            </p>
          )}
          {t.again && (
            <p className="mb-(--space-3) font-reading text-lg leading-relaxed">
              Let&rsquo;s go over this once more.
            </p>
          )}
          <QuestionCard
            quiz={{ ...t.quiz, session }}
            question={t.question}
            keys={i === pos}
            bare
            onAnswer={(ok) => answer(i, ok)}
            retry
            showing={i === pos}
            missActions={
              checkpoint && (
                <a href={checkpoint.ideaHref} className={buttonClass()}>
                  <ArrowLeft aria-hidden className="size-4" />
                  Back to the idea
                </a>
              )
            }
            refPanel={
              results[i] === false ? (
                <Reinforce turn={t} checkpoint={!!checkpoint} />
              ) : results[i] && t.again ? (
                <p className="text-sm text-ink-muted">
                  That one&rsquo;s yours now.
                </p>
              ) : undefined
            }
          />
          {t.where && (
            <p className="mt-2 type-ui-caption text-ink-muted">
              From{" "}
              <Link href={t.where.href} className="text-ink link-underline">
                {t.where.title}
              </Link>
            </p>
          )}
          {offerVoice &&
            i === 0 &&
            voices?.asked[`${t.quiz.id}/${t.question.id}`] && (
              <div className="mt-(--space-6) border-t border-rule pt-(--space-3)">
                <ReadQuestionsSwitch />
              </div>
            )}
        </section>
      ))}

      {atEnd && (
        <div className="step-in space-y-(--space-6)">
          {firsts.length > 0 && !checkpoint && (
            <div className="flex flex-wrap items-center gap-(--space-4)">
              <p className="font-reading text-lg leading-relaxed" role="status">
                {right === firsts.length
                  ? `Every one right first time: ${right} of ${firsts.length}.`
                  : `${right} of ${firsts.length} right first time, and you went over the rest.`}
              </p>
              <button
                type="button"
                onClick={restart}
                className={buttonClass("quiet")}
              >
                <RotateCcw aria-hidden className="size-4" />
                Go through them again
              </button>
            </div>
          )}
          {/* at a checkpoint every one is right by now, first time or not */}
          {done({
            right: checkpoint ? put : right,
            total: firsts.length,
            restart,
          })}
        </div>
      )}
    </div>
  );
}

/** Right after a miss: the verse to hold on to, and what comes next. */
function Reinforce({ turn, checkpoint }: { turn: Turn; checkpoint: boolean }) {
  return (
    <div className="space-y-3">
      <HoldVerse turn={turn} />
      {!checkpoint && (
        <p className="text-sm text-ink-muted">
          {turn.again
            ? "Hold on to that one. It’ll come round again in a later review."
            : "Hold on to that. It comes back once more before this step ends."}
        </p>
      )}
      {checkpoint && turn.chapter && (
        <Link href={turn.chapter.href} className={CHOICE}>
          <BookOpen aria-hidden className="size-4" />
          Read {turn.chapter.label}
        </Link>
      )}
    </div>
  );
}

/** The idea's verse after a miss: the thing to hold on to. */
function HoldVerse({ turn }: { turn: Turn }) {
  if (!turn.verse) return null;
  return (
    <figure className="relative border-b border-rule pt-5 pb-3 pl-4">
      <VerseRule small />
      <blockquote lang="en">
        <p className="font-scripture text-[1.0625rem] leading-relaxed italic">
          {turn.verse.text}
        </p>
      </blockquote>
      <figcaption className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-ui text-xs text-ink-muted">
        <cite className="font-semibold text-ink not-italic">
          {turn.verse.refLabel}
        </cite>
        <VerseLink reference={turn.verse.refLabel} />
      </figcaption>
    </figure>
  );
}

const CHOICE = buttonClass("secondary");
