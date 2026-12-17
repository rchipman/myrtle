"use client";
/**
 * The interactive parts of a Path session page (app/(focus)/path/[session]):
 * the step indicator, the "way back" capture for links out, the session's
 * status line, each idea's checkpoint, the Review step, the Reflect step and
 * the Next step.
 *
 * Feedback tone (docs/STYLE_GUIDE.md): count what is done, never what is
 * missing as a fault; nothing earned is taken away; nothing is locked.
 */
import dynamic from "next/dynamic";
import { useDeck } from "@/components/progress/deck-card";
import Link from "@/components/myrtle/link";
import {
  useEffect,
  useId,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { Button, ButtonLink, buttonClass } from "@/components/myrtle/button";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { cardMomentKey, countWord } from "@/components/progress/moments";
import type { QuestionView, QuizView } from "@/components/progress/quiz";
import { CheckRunner, type CheckItem } from "./check-runner";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { clearReturn, getReturn, setReturn } from "@/lib/path-return";
import {
  useJourney,
  useProgress,
  useToday,
  type JourneyData,
} from "@/lib/progress/hooks";
import { dueQuestionKeys, questionKey } from "@/lib/progress/rules";
import { markSeen, recordView, saveReflection } from "@/lib/progress/store";
import { usePath, usePathProgress } from "./path-context";
import { useReviewShown } from "./session-steps";
import { cn } from "@/lib/cn";

/** The card's moment, loaded only when one is due, so the cards and the
 * passport code it draws on stay off the chapter and session pages. */
const CardCelebration = dynamic(() =>
  import("@/components/progress/card-celebration").then(
    (m) => m.CardCelebration,
  ),
);

/** "two questions", "one idea": small counts in words, as the copy reads. */
const SMALL = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
];
const count = (n: number, one: string, many: string) =>
  `${n < SMALL.length ? SMALL[n] : countWord(n)} ${n === 1 ? one : many}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A session's progress, on the road or a side stop off it. */
const stepOf = (p: ReturnType<typeof usePathProgress>, session: string) =>
  p?.sessions.find((x) => x.id === session) ??
  p?.sideStops.find((x) => x.id === session);

/* ---------- the way back ---------- */

/**
 * Wraps the session. A link followed out of it (to the full idea, a book…)
 * remembers the session and the step it was clicked in, so the page it opens
 * can offer "Return to Session N". Arriving back here clears it. Also records
 * the session as the last page viewed, for explorers' "Continue".
 */
export function SessionFrame({
  session,
  n,
  title,
  side = false,
  children,
}: {
  session: string;
  /** The step's place on the road (a side stop: the step it branches from). */
  n: number;
  title: string;
  /** A side stop off the road. */
  side?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    if (getReturn()?.session === session) clearReturn();
    recordView({
      kind: "page",
      id: `path/${session}`,
      title: side ? `Side stop · ${title}` : `Step ${n} · ${title}`,
      href: `/path/${session}`,
    });
  }, [session, n, title, side]);

  function onClickCapture(e: MouseEvent<HTMLDivElement>) {
    const a = (e.target as Element).closest?.("a[href]");
    if (!a) return;
    const url = new URL((a as HTMLAnchorElement).href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname)
      return;
    if (url.pathname.startsWith("/path")) return;
    const step = a.closest("[data-step]")?.id;
    if (step) setReturn({ session, n, title, step });
  }

  return <div onClickCapture={onClickCapture}>{children}</div>;
}

/* ---------- checkpoint ---------- */

const QUIET = buttonClass("secondary");

/**
 * An idea's checkpoint on the Path: its questions one at a time, right after
 * its cards. Every question right earns the idea's card for the deck, and
 * opens Go further. A miss gives the answer and why, and offers the idea
 * again, the quiz again, or the whole chapter (CheckRunner's checkpoint).
 */
export function IdeaCheckpoint({
  session,
  idea,
  items,
  face,
  ideaHref,
  further,
}: {
  session: string;
  idea: string;
  items: CheckItem[];
  face?: CardFaceDisplay;
  /** The idea's own step ("#read-1"). */
  ideaHref: string;
  /** The idea's Go further, opened once the card is earned. */
  further?: ReactNode;
}) {
  const [fixed] = useState(items);
  // A card earned on an earlier visit skips the quiz: the step opens on Go
  // further, with the quiz a tap away (Rob, 2026-12-13). Decided once, when
  // the reader's records are in, so earning it here still plays the moment.
  const path = usePath();
  const p = usePathProgress();
  const [returning, setReturning] = useState<boolean | null>(
    path ? null : false,
  );
  if (returning === null && p)
    setReturning(!!stepOf(p, session)?.collected.includes(idea));
  if (returning === null) return null;
  if (returning)
    return (
      <CheckpointDone
        session={session}
        idea={idea}
        face={face}
        right={0}
        total={fixed.length}
        restart={() => setReturning(false)}
        ideaHref={ideaHref}
        further={further}
        returning
      />
    );
  return (
    <CheckRunner
      items={fixed}
      earlier={0}
      session={session}
      checkpoint={{ ideaHref }}
      done={({ right, total, restart }) => (
        <CheckpointDone
          session={session}
          idea={idea}
          face={face}
          right={right}
          total={total}
          restart={restart}
          ideaHref={ideaHref}
          further={further}
        />
      )}
    />
  );
}

function CheckpointDone({
  session,
  idea,
  face,
  right,
  total,
  restart,
  ideaHref,
  further,
  returning = false,
}: {
  session: string;
  idea: string;
  face?: CardFaceDisplay;
  right: number;
  total: number;
  restart: () => void;
  ideaHref: string;
  further?: ReactNode;
  /** The card was earned on an earlier visit: no score, the quiz on offer. */
  returning?: boolean;
}) {
  const p = usePathProgress();
  const s = stepOf(p, session);
  // The card counts every question's latest answer, so a card earned on an
  // earlier visit stays earned.
  const earned =
    !!s?.collected.includes(idea) || (total > 0 && right === total);
  // Earned just now, every question right: the card's own moment, once per card
  const [moment, setMoment] = useState(
    () => !!face && total > 0 && right === total && !celebrated(idea),
  );
  const back = useDeck(face?.book ?? "")?.back;
  // the celebration is the card's one moment: no toast beside it
  useEffect(() => {
    if (moment) markSeen([cardMomentKey(idea)]);
  }, [moment, idea]);
  return (
    <>
      {moment && face && back && (
        <CardCelebration
          face={face}
          back={back}
          caption={{
            title: "You earned the card",
            line: `“${face.title}” is in your ${face.bookTitle} deck now.`,
          }}
          onClose={() => {
            markCelebrated(idea);
            setMoment(false);
          }}
        />
      )}
      <div className="space-y-(--space-6)">
        <div role="status">
          {earned ? (
            <p className="font-reading text-lg leading-relaxed">
              {right === total ? `Every one right: ${right} of ${total}. ` : ""}
              {returning
                ? "You earned this card already. Here\u2019s where to go further."
                : "The card is in your deck. Here\u2019s where to go further."}
            </p>
          ) : (
            <p className="font-reading text-lg leading-relaxed">
              {right} of {total} right. Get every one right to earn this
              idea&rsquo;s card.
            </p>
          )}
        </div>
        {returning && (
          <div>
            <button type="button" onClick={restart} className={QUIET}>
              <RotateCcw aria-hidden className="size-4" />
              Take the quiz again
            </button>
          </div>
        )}
        {!earned && (
          <div className="flex flex-wrap gap-(--space-2)">
            <button type="button" onClick={restart} className={QUIET}>
              <RotateCcw aria-hidden className="size-4" />
              Take the quiz again
            </button>
            <a href={ideaHref} className={QUIET}>
              <ArrowLeft aria-hidden className="size-4" />
              Back to the idea
            </a>
          </div>
        )}
        {/* Earned, the card is in the deck in the top controls and the step
          is the idea's Go further, one open sheet (Rob, 2026-12-13) */}
        {face && !earned && (
          <CollectibleCard face={face} collected={false} heading="h4" />
        )}
        {earned && further && <div className="pt-(--space-4)">{further}</div>}
      </div>
    </>
  );
}

/**
 * A checkpoint step's heading: "Earn the card" until it is earned, then the
 * idea's "Go further", which the step has become (Rob, 2026-12-13).
 */
export function CheckpointTitle({
  session,
  idea,
}: {
  session: string;
  idea: string;
}) {
  const s = stepOf(usePathProgress(), session);
  return s?.collected.includes(idea) ? "Go further" : "Earn the card";
}

const CELEBRATED = "myrtle:cards-celebrated";

/** Whether a card's moment has played already (on this device). */
function celebrated(idea: string) {
  try {
    return (
      JSON.parse(localStorage.getItem(CELEBRATED) ?? "[]") as string[]
    ).includes(idea);
  } catch {
    return false;
  }
}

function markCelebrated(idea: string) {
  try {
    const all = JSON.parse(
      localStorage.getItem(CELEBRATED) ?? "[]",
    ) as string[];
    if (!all.includes(idea))
      localStorage.setItem(CELEBRATED, JSON.stringify([...all, idea]));
  } catch {}
}

/* ---------- review ---------- */

export type ReviewPoolItem = {
  quiz: Pick<QuizView, "id" | "book" | "idea">;
  question: QuestionView;
  /** The idea's title. */
  from: string;
  /** The idea to look back at, when it has a page of its own. */
  where?: { title: string; href: string };
  verse?: { text: string; refLabel: string };
};

/**
 * The session's review: up to three questions from earlier sessions that are
 * due, one at a time, then the session's cards. (Each idea's own questions
 * are its checkpoint, right after its cards.)
 */
export function SessionCheck({
  session,
  quizzes,
  pool,
  faces,
}: {
  session: string;
  quizzes: Array<{
    quiz: QuizView;
    title: string;
    /** The idea card's verse. */
    verse?: { text: string; refLabel: string };
    /** Each question's own short passage, by question id. */
    verses?: Record<string, { text: string; refLabel: string }>;
  }>;
  /** Questions from earlier sessions' quizzes, by questionKey. */
  pool: Record<string, ReviewPoolItem>;
  faces: CardFaceDisplay[];
}) {
  const progress = useProgress();
  const today = useToday();
  // Wait for the reader's records: which earlier questions are due.
  if (!progress || !today)
    return (
      <p className="type-ui-caption text-ink-muted">
        Getting the questions ready…
      </p>
    );
  const own: CheckItem[] = quizzes.flatMap(({ quiz, title, verse, verses }) =>
    quiz.questions.map((question) => ({
      key: questionKey(quiz.id, question.id),
      quiz: { id: quiz.id, book: quiz.book, idea: quiz.idea },
      question,
      from: title,
      verse: verses?.[question.id] ?? verse,
    })),
  );
  const due: CheckItem[] = pickDue(pool, progress, today).map((k) => ({
    key: k,
    quiz: pool[k].quiz,
    question: pool[k].question,
    from: pool[k].from,
    where: pool[k].where,
    verse: pool[k].verse,
  }));
  // A stop with nothing due has no Review step (SessionSteps), so this is
  // only a fallback for a link that lands here after the reader answered.
  if (own.length + due.length === 0)
    return <SessionCards session={session} faces={faces} />;
  return (
    <FixedCheck
      session={session}
      items={[...own, ...due]}
      earlier={due.length}
      faces={faces}
    />
  );
}

/** Fixed for this visit: answering doesn't swap the due questions under the reader. */
function FixedCheck({
  session,
  items,
  earlier,
  faces,
}: {
  session: string;
  items: CheckItem[];
  earlier: number;
  faces: CardFaceDisplay[];
}) {
  const [fixed] = useState({ items, earlier });
  return (
    <CheckRunner
      items={fixed.items}
      earlier={fixed.earlier}
      session={session}
      done={() => <SessionCards session={session} faces={faces} />}
    />
  );
}

function pickDue(
  pool: Record<string, ReviewPoolItem>,
  progress: NonNullable<ReturnType<typeof useProgress>>,
  today: string,
) {
  return dueQuestionKeys(progress, today, Object.keys(pool)).slice(0, 3);
}

/**
 * The cards a stop's questions earn. They sit under the Review questions; on a
 * stop with no Review step they ride on Reflect as a short row.
 */
export function SessionCards({
  session,
  faces,
  compact,
}: {
  session: string;
  faces: CardFaceDisplay[];
  /** On Reflect, when the stop has no Review step. */
  compact?: boolean;
}) {
  const p = usePathProgress();
  const s = stepOf(p, session);
  const collected = new Set(s?.collected ?? []);
  if (faces.length === 0) return null;
  return (
    <section
      aria-labelledby="session-cards"
      className={compact ? "mt-(--space-8)" : undefined}
    >
      <h3 id="session-cards" className="type-headline-s">
        {compact ? "Cards you collected here" : "Your cards from this step"}
      </h3>
      <p className="mt-1 type-ui-caption text-ink-muted" role="status">
        {s
          ? s.questionsLeft === 0
            ? faces.length === 1
              ? "Collected. It's on your shelf in My Journey."
              : "All collected. They're on your shelf in My Journey."
            : `${capital(count(s.questionsLeft, "question", "questions"))} left to collect ${faces.length === 1 ? "this step's card" : "this step's cards"}. Go through them again whenever you like.`
          : "Answer every question about an idea right to collect its card."}
      </p>
      <ul className="mt-(--space-4) grid grid-cols-[repeat(auto-fill,240px)] justify-center gap-x-6 gap-y-8 sm:justify-start">
        {faces.map((f) => (
          <li key={f.idea}>
            <CollectibleCard
              face={f}
              collected={collected.has(f.idea)}
              heading="h4"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- reflect ---------- */

/** A private note for the session, kept with the reader's progress. */
export function Reflection({
  session,
  prompt,
}: {
  session: string;
  prompt: string;
}) {
  const progress = useProgress();
  const saved = progress?.reflections.findLast((r) => r.session === session);
  if (!progress) return null;
  return (
    <ReflectionForm
      key={session}
      session={session}
      prompt={prompt}
      initial={saved?.text ?? ""}
    />
  );
}

function ReflectionForm({
  session,
  prompt,
  initial,
}: {
  session: string;
  prompt: string;
  initial: string;
}) {
  const id = useId();
  const [text, setText] = useState(initial);
  const [status, setStatus] = useState("");
  const changed = text !== initial;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        saveReflection(session, text);
        setStatus(text.trim() ? "Saved." : "Cleared.");
      }}
    >
      <label
        htmlFor={id}
        className="block font-reading text-lg leading-relaxed"
      >
        {prompt}
      </label>
      <p id={`${id}-note`} className="mt-1 type-ui-caption text-ink-muted">
        Stays in this browser.
      </p>
      <textarea
        id={id}
        aria-describedby={`${id}-note`}
        value={text}
        maxLength={2000}
        rows={5}
        onChange={(e) => {
          setText(e.target.value);
          setStatus("");
        }}
        className="mt-(--space-3) block w-full max-w-2xl rounded-md border border-rule-strong bg-surface p-(--space-3) font-reading text-lg leading-relaxed text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      />
      <div className="mt-(--space-3) flex items-center gap-(--space-4)">
        <Button type="submit" disabled={!changed}>
          Save note
        </Button>
        <span role="status" className="type-ui-caption text-ink-muted">
          {status}
        </span>
      </div>
    </form>
  );
}

/* ---------- next ---------- */

export type NextSession = {
  id: string;
  n: number;
  title: string;
  era: string;
  minutes: number;
};

/** Another path, offered after a path's last step. */
export type OnwardPath = {
  id: string;
  title: string;
  summary: string;
  steps: number;
  href: string;
};

/**
 * What comes next. A milestone review waiting comes first, gently (it opens
 * the way on the journey, never the path); otherwise the next session. If
 * this session isn't done yet, it says kindly what is left, and still offers
 * the way on. After a path's last step there is no next session, so it
 * offers other paths to walk instead (`onward`). A side stop (`road`) leads
 * back to the road instead: the road session after the one it branches
 * from, or the board when there is none.
 */
export function NextStep({
  session,
  next,
  onward = [],
  allHref = "/path",
  road,
  data,
}: {
  session: string;
  next: NextSession | null;
  onward?: OnwardPath[];
  allHref?: string;
  /** Set on a side stop: where the road picks up again (null: the board). */
  road?: { next: NextSession | null };
  data: JourneyData;
}) {
  const j = useJourney(data);
  const p = usePathProgress();
  const s = stepOf(p, session);
  const review = !!j && j.pending.length > 0;

  const left: string[] = [];
  if (s && !s.complete) {
    if (s.toRead.length)
      left.push(`${capital(count(s.toRead.length, "idea", "ideas"))} to read`);
    if (s.questionsLeft)
      left.push(
        `${left.length ? count(s.questionsLeft, "question", "questions") : capital(count(s.questionsLeft, "question", "questions"))} left to collect this step's cards`,
      );
  }
  const nextHref = next ? `/path/${next.id}` : "/journey";
  const nextLabel = next ? `Step ${next.n}: ${next.title}` : "My Journey";

  if (road) {
    const back = road.next;
    return (
      <div className="space-y-(--space-5)">
        <p className="font-reading text-lg leading-relaxed">
          {s?.complete
            ? "This side stop is done. "
            : left.length > 0
              ? `${left.join(", and ")}. You can come back to them any time. `
              : ""}
          A side stop is never needed to go on, so step back onto the road
          whenever you like.
        </p>
        {back && (
          <div className="max-w-xl border-t border-rule pt-(--space-4)">
            <p className="type-kicker text-ink">
              Back on the road · Step {back.n} · {back.era}
            </p>
            <p className="mt-(--space-1) type-headline-s">{back.title}</p>
            <p className="mt-(--space-1) type-ui-caption text-ink-muted">
              About {back.minutes} minutes
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-(--space-3)">
          <ButtonLink href={back ? `/path/${back.id}` : allHref}>
            Back to the road
            <ArrowRight aria-hidden className="size-4" />
          </ButtonLink>
          <Link
            href={allHref}
            className="type-ui-caption text-ink-muted link-underline hover:text-ink"
          >
            All steps
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-(--space-5)">
      {s?.complete && (
        <p className="font-reading text-lg leading-relaxed">
          {p?.finished
            ? "That's the whole path walked. Every step stays open to read again."
            : "This step is done."}
        </p>
      )}
      {left.length > 0 && (
        <p className="font-reading text-lg leading-relaxed">
          {left.join(", and ")}. You can come back to them any time.
        </p>
      )}

      {next && (
        <div className="max-w-xl border-t border-rule pt-(--space-4)">
          <p className="type-kicker text-ink">
            Next · Step {next.n} · {next.era}
          </p>
          <p className="mt-(--space-1) type-headline-s">{next.title}</p>
          <p className="mt-(--space-1) type-ui-caption text-ink-muted">
            About {next.minutes} minutes
          </p>
        </div>
      )}

      {!next && onward.length > 0 && (
        <section aria-labelledby="onward" className="max-w-2xl">
          <h3 id="onward" className="type-ui-heading text-ink">
            Where now? Another path to walk
          </h3>
          <ul className="mt-(--space-3) grid gap-(--space-3)">
            {onward.map((o) => (
              <li key={o.id}>
                <Link
                  href={o.href}
                  className={cn(
                    "group block border-t border-rule pt-(--space-3) hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                  )}
                >
                  <span className="flex items-baseline justify-between gap-(--space-3)">
                    <span className="type-headline-s">{o.title}</span>
                    <span className="shrink-0 type-ui-caption text-ink-muted">
                      {o.steps} steps
                    </span>
                  </span>
                  <span className="mt-(--space-1) block font-reading leading-relaxed text-ink-muted">
                    {o.summary}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {j?.station && (
        <p className="type-ui-caption text-ink-muted">
          On your journey: {j.station.current.place}
          {j.station.next &&
            ` · ${j.station.along}% of the way to ${j.station.next.place}`}
        </p>
      )}

      {review ? (
        <div className="space-y-(--space-3)">
          <p className="font-ui text-[0.9375rem]">
            Before the next step, a short review of your cards.
          </p>
          <div className="flex flex-wrap items-center gap-(--space-3)">
            <ButtonLink href="/journey/review">Review your cards</ButtonLink>
            <ButtonLink href={nextHref} prefetch="auto" variant="secondary">
              {next ? "Go on to the next step" : "My Journey"}
            </ButtonLink>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-(--space-3)">
          <ButtonLink href={nextHref} prefetch="auto">
            {next ? `Next: ${nextLabel}` : "See My Journey"}
            <ArrowRight aria-hidden className="size-4" />
          </ButtonLink>
          <Link
            href={allHref}
            className="type-ui-caption text-ink-muted link-underline hover:text-ink"
          >
            All steps
          </Link>
        </div>
      )}
    </div>
  );
}

/** The step's cards, on the step after a skipped Review. Nothing when Review shows. */
export function CardsWhenReviewSkipped({
  session,
  faces,
}: {
  session: string;
  faces: CardFaceDisplay[];
}) {
  const shown = useReviewShown();
  if (shown) return null;
  return <SessionCards session={session} faces={faces} compact />;
}
