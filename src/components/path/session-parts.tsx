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
import { useDeck, useDecks } from "@/components/progress/deck-card";
import type { Standing } from "@/components/progress/deck-shelf";
import Link from "@/components/myrtle/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { Button, ButtonLink, buttonClass } from "@/components/myrtle/button";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { FixedFace } from "@/components/progress/card-face";
import { CardBack } from "@/components/myrtle/card-back";
import { cardMomentKey, countWord } from "@/components/progress/moments";
import type { QuestionView, QuizView } from "@/components/progress/quiz";
import { CheckRunner, type CheckItem } from "./check-runner";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { useFlowTarget } from "@/lib/flow";
import { clearReturn, getReturn, setReturn } from "@/lib/path-return";
import {
  useJourney,
  useJourneyData,
  useProgress,
  useToday,
} from "@/lib/progress/hooks";
import { dueQuestionKeys, questionKey } from "@/lib/progress/rules";
import {
  markSeen,
  recordView,
  saveReflection,
  setMode,
} from "@/lib/progress/store";
import { modeUnset } from "@/lib/progress/checkpoints";
import { usePath, usePathProgress } from "./path-context";
import { useReviewShown } from "./session-steps";

/** The card's moment, loaded only when one is due, so the cards and the
 * passport code it draws on stay off the chapter and session pages. */
const CardCelebration = dynamic(() =>
  import("@/components/progress/card-celebration").then(
    (m) => m.CardCelebration,
  ),
);

/** The deck's hand, opened from the small fan on Reflect. */
const Spread = dynamic(() =>
  import("@/components/progress/deck-shelf").then((m) => m.Spread),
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
    // A link in the step footer (Read it in Scripture) sits outside every
    // step: it returns to the step on screen.
    const step =
      a.closest("[data-step]")?.id ??
      document.querySelector("[data-step]:not([hidden])")?.id;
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
}: {
  session: string;
  idea: string;
  items: CheckItem[];
  face?: CardFaceDisplay;
  /** The idea's own step ("#read-1"). */
  ideaHref: string;
}) {
  const [fixed] = useState(items);
  const progress = useProgress();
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
  // no mode chosen yet: the first questions a reader meets offer the choice
  if (progress && modeUnset(progress)) return <ModeOffer />;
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
        />
      )}
    />
  );
}

/**
 * The first checkpoint a reader meets with no mode chosen (Rob, 2026-12-22):
 * the choice between answering for the gilt stamp (Scholar) and simply
 * exploring (Explorer), made once and kept; Settings, Questions changes it.
 * The words are Rob's, shortened; the narrator waits here for the choice.
 */
function ModeOffer() {
  const root = useRef<HTMLElement>(null);
  // Continue waits for the choice, as it waits for an answer
  useFlowTarget(root, {
    more: true,
    wait: true,
    back: false,
    label: "Choose",
    go: () => {},
  });
  return (
    <section
      ref={root}
      data-mode-offer
      className="mx-auto max-w-prose text-pretty"
    >
      <p className="type-ui-label text-ink-muted">A challenge for you</p>
      <p className="mt-(--space-3) font-reading text-lg leading-relaxed">
        If you&rsquo;d like to earn the gilt stamp in your passport for this
        stop and every other, take the Scholar&rsquo;s path: a few questions at
        each idea, to hold on to what you&rsquo;re learning. Answer them right
        and the gilt is yours; you can always come back and try again.
      </p>
      <p className="mt-(--space-3) font-reading text-lg leading-relaxed">
        Or you can simply explore. You&rsquo;ll collect a traveller&rsquo;s
        stamp at each stop, and we&rsquo;ll track your progress either way.
      </p>
      <div className="mt-(--space-5) flex flex-wrap gap-(--space-3)">
        <Button onClick={() => setMode("scholar")}>
          Take the Scholar&rsquo;s path
        </Button>
        <Button variant="secondary" onClick={() => setMode("explorer")}>
          Just explore
        </Button>
      </div>
      <p className="mt-(--space-3) type-ui-caption text-ink-muted">
        You can change this in Settings, under Questions.
      </p>
    </section>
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
  returning = false,
}: {
  session: string;
  idea: string;
  face?: CardFaceDisplay;
  right: number;
  total: number;
  restart: () => void;
  ideaHref: string;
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
                ? "You earned this card already."
                : "The card is in your deck."}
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
        {/* Earned, the card is in the deck in the top controls; Go further is
          the step after (Rob, 2026-12-22) */}
        {face && !earned && (
          <CollectibleCard face={face} collected={false} heading="h4" />
        )}
      </div>
    </>
  );
}

/**
 * A checkpoint step's heading: "Earn the card" until it is earned, then
 * "The card is yours" (Go further is its own step now, Rob 2026-12-22).
 */
export function CheckpointTitle({
  session,
  idea,
}: {
  session: string;
  idea: string;
}) {
  const s = stepOf(usePathProgress(), session);
  return s?.collected.includes(idea) ? "The card is yours" : "Earn the card";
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
  // the questions first found, kept for the visit: answering the last one
  // due leaves the runner up to show how it went and turn to the cards, and
  // the narrator's Review wait to end with it (path-narration-every-slide)
  const [kept, setKept] = useState<CheckItem[] | null>(null);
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
  const items = kept ?? [...own, ...due];
  if (!kept && items.length) setKept(items);
  // A stop with nothing due has no Review step (SessionSteps), so this is
  // only a fallback for a link that lands here after the reader answered.
  if (items.length === 0)
    return <SessionCards session={session} faces={faces} />;
  return (
    <FixedCheck
      session={session}
      items={items}
      earlier={items.length - own.length}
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
 * The cards a stop's questions earn, under the Review questions. On a stop
 * with no Review step they sit small beside the reflection (ReflectCards).
 */
export function SessionCards({
  session,
  faces,
}: {
  session: string;
  faces: CardFaceDisplay[];
}) {
  const p = usePathProgress();
  const s = stepOf(p, session);
  const collected = new Set(s?.collected ?? []);
  if (faces.length === 0) return null;
  return (
    <section aria-labelledby="session-cards">
      <h3 id="session-cards" className="type-headline-s">
        Your cards from this step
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
  aside,
}: {
  session: string;
  prompt: string;
  /** Beside the note on a wide screen, under it on a phone: the stop's cards. */
  aside?: ReactNode;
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
      aside={aside}
    />
  );
}

function ReflectionForm({
  session,
  prompt,
  initial,
  aside,
}: {
  session: string;
  prompt: string;
  initial: string;
  aside?: ReactNode;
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
      // the cards in a column beside the note, when they show (reflect-cards-beside)
      className="sm:has-[[data-reflect-cards]]:grid sm:has-[[data-reflect-cards]]:grid-cols-[minmax(0,1fr)_12.5rem] sm:has-[[data-reflect-cards]]:gap-x-(--space-6)"
    >
      {/* the question, marked while it is read aloud (follow along) */}
      <label
        htmlFor={id}
        data-said="reflect"
        className="now-verse block font-reading text-lg leading-relaxed sm:col-span-2"
      >
        {prompt}
      </label>
      <p
        id={`${id}-note`}
        className="mt-1 type-ui-caption text-ink-muted sm:col-span-2"
      >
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
        className={`mt-(--space-3) block w-full max-w-2xl rounded-md border border-rule-strong bg-surface p-(--space-3) font-reading text-lg leading-relaxed text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${aside ? "max-sm:h-28" : ""}`}
      />
      <div className="mt-(--space-3) flex items-center gap-(--space-4)">
        <Button type="submit" disabled={!changed}>
          Save note
        </Button>
        <span role="status" className="type-ui-caption text-ink-muted">
          {status}
        </span>
      </div>
      {aside && (
        <div className="sm:col-start-2 sm:row-span-2 sm:row-start-3">
          {aside}
        </div>
      )}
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
 * A side stop's last step: back to the road, to the session after the one it
 * branches from, or the board when there is none. (A road stop ends on
 * Reflect, whose button starts the move to the next stop: go-on.tsx.)
 */
export function NextStep({
  session,
  allHref = "/path",
  road,
}: {
  session: string;
  allHref?: string;
  /** Where the road picks up again (null: the board). */
  road: { next: NextSession | null };
}) {
  const p = usePathProgress();
  const s = stepOf(p, session);
  const left: string[] = [];
  if (s && !s.complete) {
    if (s.toRead.length)
      left.push(`${capital(count(s.toRead.length, "idea", "ideas"))} to read`);
    if (s.questionsLeft)
      left.push(
        `${left.length ? count(s.questionsLeft, "question", "questions") : capital(count(s.questionsLeft, "question", "questions"))} left to collect this step's cards`,
      );
  }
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
  return <ReflectCards session={session} faces={faces} />;
}

/** The fan's card width: My Journey's (Glance), drawn at the grid size and scaled down. */
const FAN = 112;
const FACE = 240;

/**
 * The stop's cards on Reflect, small and fanned as My Journey fans them
 * (Glance), beside the note on a wide screen and in a short row under it on
 * a phone, so nobody scrolls past a full-size card (Rob, 2026-12-18). A tap
 * opens them full size in the deck's Spread, on the card tapped.
 */
function ReflectCards({
  session,
  faces,
}: {
  session: string;
  faces: CardFaceDisplay[];
}) {
  const id = useId();
  const p = usePathProgress();
  const s = stepOf(p, session);
  const collected = new Set(s?.collected ?? []);
  const [open, setOpen] = useState<number | null>(null);
  if (faces.length === 0) return null;
  const n = faces.length;
  const has = faces.filter((f) => collected.has(f.idea)).length;
  const fan = faces.slice(0, 3);
  const order = [1, 0, 2].filter((i) => i < fan.length);
  const mid = (order.length - 1) / 2;
  const words =
    has === n
      ? n === 1
        ? "Collected. It's on your shelf in My Journey."
        : "All collected. They're on your shelf in My Journey."
      : has === 0
        ? n === 1
          ? "Not collected yet. Tap to open it."
          : "None collected yet. Tap one to open it."
        : `${capital(word(has))} of ${word(n)} collected. Tap one to open it.`;
  return (
    <section
      data-reflect-cards=""
      aria-labelledby={id}
      className="mt-(--space-4) flex items-center gap-(--space-4) border-t border-rule pt-(--space-3) sm:mt-(--space-3) sm:flex-col sm:border-0 sm:pt-0 sm:text-center"
    >
      <div
        className={`relative shrink-0 sm:w-[200px] ${fan.length > 1 ? "h-32 w-[140px] sm:h-[186px]" : "h-[116px] w-[80px] sm:h-[164px]"}`}
      >
        <div
          className={`absolute top-1 flex w-[200px] origin-top-left scale-70 justify-center sm:left-0 sm:scale-100 ${fan.length > 1 ? "left-0" : "-left-[31px]"}`}
        >
          {order.map((i, k) => {
            const f = fan[i];
            const d = k - mid;
            const got = collected.has(f.idea);
            return (
              <button
                key={f.idea}
                type="button"
                onClick={() => setOpen(i)}
                aria-label={`Open ${f.title}${got ? "" : ", not collected yet"}`}
                className="absolute top-0 cursor-pointer rounded-md shadow-md hover:z-20! focus-visible:z-20! focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                style={{
                  transform: `translateX(${d * 34}px) translateY(${Math.abs(d) * 8}px) rotate(${d * 9}deg)`,
                  zIndex: 10 - i,
                }}
              >
                <FanCard face={f} collected={got} />
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <h3 id={id} className="type-kicker text-ink">
          This stop&rsquo;s cards
        </h3>
        <p className="mt-1 type-ui-caption text-ink-muted" role="status">
          {words}
        </p>
      </div>
      {open !== null && (
        <OpenCards
          session={session}
          faces={faces}
          collected={collected}
          start={open}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}

const word = (n: number) => (n < SMALL.length ? SMALL[n] : countWord(n));

/** One small card in the fan: its face once collected, else its book's back. */
function FanCard({
  face,
  collected,
}: {
  face: CardFaceDisplay;
  collected: boolean;
}) {
  const deck = useDeck(face.book);
  const box = { width: FAN, height: (FAN * 7) / 5 };
  if (collected)
    return (
      <span inert className="block overflow-hidden rounded-md" style={box}>
        <span
          className="block origin-top-left"
          style={{ width: FACE, transform: `scale(${FAN / FACE})` }}
        >
          <FixedFace face={face} width={FACE} scene={false} />
        </span>
      </span>
    );
  // face down until collected (Rob, 2026-12-15: never a greyed face)
  return deck?.back ? (
    <span inert className="block">
      <CardBack back={deck.back} width={FAN} />
    </span>
  ) : (
    <span
      className="block rounded-md border border-rule bg-surface-sunken"
      style={box}
    />
  );
}

/** The stop's cards opened full size: the deck's Spread, on the card tapped. */
function OpenCards({
  session,
  faces,
  collected,
  start,
  onClose,
}: {
  session: string;
  faces: CardFaceDisplay[];
  collected: Set<string>;
  start: number;
  onClose: () => void;
}) {
  const decks = useDecks(faces.map((f) => f.book));
  const backs = new Map([...decks].map(([book, d]) => [book, d.back]));
  // each collected card's standing as My Journey has it (strength, practice,
  // explorer); a card just taken here and not yet summed there stands plain
  const cards = useJourney(useJourneyData())?.cards ?? [];
  const mine = new Map(cards.map((c) => [c.idea, c]));
  const standing = new Map<string, Standing>(
    [...collected].map((idea) => [idea, mine.get(idea) ?? {}]),
  );
  return (
    <Spread
      deck={{ id: session, title: "This stop’s cards", faces, backs }}
      standing={standing}
      start={start}
      onClose={onClose}
    />
  );
}
