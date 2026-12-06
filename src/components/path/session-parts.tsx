"use client";
/**
 * The interactive parts of a Path session page (app/(site)/path/[session]):
 * the step indicator, the "way back" capture for links out, the session's
 * status line, the Check step, the Reflect step and the Next step.
 *
 * Feedback tone (docs/STYLE_GUIDE.md): count what is done, never what is
 * missing as a fault; nothing earned is taken away; nothing is locked.
 */
import Link from "next/link";
import {
  useEffect,
  useId,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";
import { ArrowRight, Check } from "lucide-react";
import { Button, ButtonLink } from "@/components/myrtle/button";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { countWord } from "@/components/progress/moments";
import {
  Quiz,
  QuestionCard,
  type QuestionView,
  type QuizView,
} from "@/components/progress/quiz";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { clearReturn, getReturn, setReturn } from "@/lib/path-return";
import {
  useJourney,
  useProgress,
  useToday,
  type JourneyData,
} from "@/lib/progress/hooks";
import { dueReviewsFor, questionKey } from "@/lib/progress/rules";
import { recordView, saveReflection } from "@/lib/progress/store";
import { usePathProgress } from "./path-context";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

export type Step = { id: string; label: string };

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

/* ---------- the step indicator ---------- */

/**
 * The session's steps as anchor links, with the step in view marked
 * (aria-current="step"). Sticky under the header so the way around is always
 * one tap away.
 */
export function StepNav({ steps }: { steps: Step[] }) {
  const [here, setHere] = useState(steps[0]?.id);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = steps.find((s) => seen.get(s.id));
        if (first) setHere(first.id);
      },
      { rootMargin: "-20% 0px -55% 0px" },
    );
    for (const s of steps) {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [steps]);
  return (
    <nav
      aria-label="Steps in this session"
      className="sticky top-0 z-30 -mx-6 border-b border-rule bg-page/95 px-6 backdrop-blur-sm md:-mx-12 md:px-12 lg:mx-0 lg:px-0"
    >
      <ol className="flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
        {steps.map((s, i) => (
          <li key={s.id} className="shrink-0">
            <a
              href={`#${s.id}`}
              aria-current={here === s.id ? "step" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-2 rounded-pill px-3 type-ui-caption whitespace-nowrap text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                here === s.id && "bg-ink/5 font-medium text-ink",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-6 place-items-center rounded-full border text-[0.75rem] tabular-nums",
                  here === s.id ? "border-ink" : "border-rule-strong",
                )}
              >
                {i + 1}
              </span>
              {s.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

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
  children,
}: {
  session: string;
  n: number;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (getReturn()?.session === session) clearReturn();
    recordView({
      kind: "page",
      id: `path/${session}`,
      title: `Session ${n} · ${title}`,
      href: `/path/${session}`,
    });
  }, [session, n, title]);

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

/* ---------- status line ---------- */

/** "Done" for a finished session; otherwise what is done so far, counted kindly. */
export function SessionStatus({ session }: { session: string }) {
  const p = usePathProgress();
  const s = p?.sessions.find((x) => x.id === session);
  if (!s) return null;
  if (s.complete)
    return (
      <span className="inline-flex items-center gap-1 rounded-pill border border-rule-strong px-2 py-0.5 type-ui-caption font-medium text-ink">
        <Check aria-hidden className="size-3.5" /> Session done
      </span>
    );
  if (!s.started) return null;
  return (
    <span className="type-ui-caption text-ink-muted">
      {capital(count(s.read.length, "idea", "ideas"))} read
      {s.collected.length > 0 &&
        ` · ${count(s.collected.length, "card", "cards")} collected`}
    </span>
  );
}

/* ---------- check ---------- */

export type ReviewPoolItem = {
  quiz: Pick<QuizView, "id" | "book" | "idea">;
  question: QuestionView;
  where: { title: string; href: string };
};

/**
 * The session's quizzes (answer every question right to collect the idea's
 * card), then up to three questions from earlier sessions that are due for
 * review, then the session's cards: collected faces, or quiet backs.
 */
export function SessionCheck({
  session,
  quizzes,
  pool,
  faces,
}: {
  session: string;
  quizzes: Array<{ quiz: QuizView; title: string }>;
  /** Questions from earlier sessions' quizzes, by questionKey. */
  pool: Record<string, ReviewPoolItem>;
  faces: CardFaceDisplay[];
}) {
  const p = usePathProgress();
  const s = p?.sessions.find((x) => x.id === session);
  const collected = new Set(s?.collected ?? []);
  return (
    <div className="space-y-(--space-7)">
      {quizzes.map(({ quiz, title }) => (
        <Quiz
          key={quiz.id}
          quiz={quiz}
          title={title}
          headingId={`check-${quiz.id}`}
          headingLevel="h3"
        />
      ))}
      <DueReviews pool={pool} />
      {faces.length > 0 && (
        <section aria-labelledby="session-cards">
          <h3 id="session-cards" className="type-headline-s">
            Your cards from this session
          </h3>
          <p className="mt-1 type-ui-caption text-ink-muted" role="status">
            {s
              ? s.questionsLeft === 0
                ? faces.length === 1
                  ? "Collected. It's on your shelf in My Journey."
                  : "All collected. They're on your shelf in My Journey."
                : `${capital(count(s.questionsLeft, "question", "questions"))} left to collect ${faces.length === 1 ? "this session's card" : "this session's cards"}.`
              : "Answer every question about an idea right to collect its card."}
          </p>
          <ul className="mt-(--space-4) grid gap-(--space-4) sm:grid-cols-2">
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
      )}
    </div>
  );
}

/** Up to three due questions from earlier sessions, chosen once when the step opens. */
function DueReviews({ pool }: { pool: Record<string, ReviewPoolItem> }) {
  const progress = useProgress();
  const today = useToday();
  if (!progress || !today) return null;
  return <DueReviewList pool={pool} keys={pickDue(pool, progress, today)} />;
}

function pickDue(
  pool: Record<string, ReviewPoolItem>,
  progress: Parameters<typeof dueReviewsFor>[0],
  today: string,
) {
  return dueReviewsFor(progress, today)
    .map((c) => questionKey(c.quiz, c.q))
    .filter((k) => pool[k])
    .slice(0, 3);
}

function DueReviewList({
  pool,
  keys,
}: {
  pool: Record<string, ReviewPoolItem>;
  keys: string[];
}) {
  // Fixed for this visit: answering a question doesn't swap the list under the reader.
  const [fixed] = useState(keys);
  if (fixed.length === 0) return null;
  return (
    <section aria-labelledby="from-earlier">
      <h3 id="from-earlier" className="type-headline-s">
        From earlier sessions
      </h3>
      <p className="mt-1 type-ui-caption text-ink-muted">
        A few questions coming round again, so they stick.
      </p>
      <ol className="mt-(--space-4) space-y-4">
        {fixed.map((k, i) => {
          const item = pool[k];
          return (
            <li key={k}>
              <QuestionCard
                quiz={item.quiz}
                question={item.question}
                number={i + 1}
              />
              <p className="mt-2 type-ui-caption text-ink-muted">
                From{" "}
                <Link
                  href={item.where.href}
                  className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
                >
                  {item.where.title}
                </Link>
              </p>
            </li>
          );
        })}
      </ol>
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
  const saved = progress?.reflections.find((r) => r.session === session);
  if (!progress) return null;
  return (
    <ReflectionForm
      key={saved?.at ?? 0}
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
        <Button type="submit" variant="secondary" disabled={!changed}>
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

/**
 * What comes next. A milestone review waiting comes first, gently (it opens
 * the way on the journey, never the path); otherwise the next session. If
 * this session isn't done yet, it says kindly what is left, and still offers
 * the way on.
 */
export function NextStep({
  session,
  next,
  data,
}: {
  session: string;
  next: NextSession | null;
  data: JourneyData;
}) {
  const j = useJourney(data);
  const p = usePathProgress();
  const s = p?.sessions.find((x) => x.id === session);
  const review = !!j && j.pending.length > 0;

  const left: string[] = [];
  if (s && !s.complete) {
    if (s.toRead.length)
      left.push(`${capital(count(s.toRead.length, "idea", "ideas"))} to read`);
    if (s.questionsLeft)
      left.push(
        `${left.length ? count(s.questionsLeft, "question", "questions") : capital(count(s.questionsLeft, "question", "questions"))} left to collect this session's cards`,
      );
  }
  const nextHref = next ? `/path/${next.id}` : "/journey";
  const nextLabel = next ? `Session ${next.n}: ${next.title}` : "My Journey";

  return (
    <div className="space-y-(--space-5)">
      {s?.complete && (
        <p className="font-reading text-lg leading-relaxed">
          {p?.finished
            ? "That's the whole path walked. Every session stays open to read again."
            : "This session is done."}
        </p>
      )}
      {left.length > 0 && (
        <p className="font-reading text-lg leading-relaxed">
          {left.join(", and ")}. You can come back to them any time.
        </p>
      )}

      {next && (
        <div className={cn(CARD, "max-w-xl")}>
          <p className="type-ui-overline text-ink-muted">
            Next · Session {next.n} · {next.era}
          </p>
          <p className="mt-(--space-1) type-headline-s">{next.title}</p>
          <p className="mt-(--space-1) type-ui-caption text-ink-muted">
            About {next.minutes} minutes
          </p>
        </div>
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
            Before the next session, a short review of your cards.
          </p>
          <div className="flex flex-wrap items-center gap-(--space-3)">
            <ButtonLink href="/journey/review">Review your cards</ButtonLink>
            <ButtonLink href={nextHref} variant="secondary">
              {next ? "Go on to the next session" : "My Journey"}
            </ButtonLink>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-(--space-3)">
          <ButtonLink href={nextHref}>
            {next ? `Next: ${nextLabel}` : "See My Journey"}
            <ArrowRight aria-hidden className="size-4" />
          </ButtonLink>
          <Link
            href="/path"
            className="type-ui-caption text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink hover:decoration-ink"
          >
            All sessions
          </Link>
        </div>
      )}
    </div>
  );
}
