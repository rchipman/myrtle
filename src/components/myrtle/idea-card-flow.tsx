"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CollectibleCard } from "@/components/progress/collectible-card";
import type { QuizView } from "@/components/progress/quiz";
import { ReadTracker } from "@/components/progress/reading";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { markSeen, recordQuizAnswer } from "@/lib/progress/store";
import { FOCUS_PRIMARY, FOCUS_QUIET } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { GrowingSprig } from "./growing-sprig";
import { QuizChoice, type ChoiceState } from "./quiz-choice";

type Step = { href: string; title: string };
type Answer = { picked: number | null; tried: number[]; solved: boolean };

const LETTERS = "ABCDE";

/**
 * A key idea read as one card, a page at a time, in the manner of Deepstash.
 * The frame stays put: the close button and a segmented progress bar at the
 * top, the controls at the foot; only what is inside changes. The opening
 * page, then each page of reading (a picture and a paragraph or two) slides
 * up into place; going back slides down. Then three questions, one at a time:
 * a miss offers to go back to the page that explains it, then to try again,
 * and never shows the answer. Each right answer unfurls leaves on a myrtle
 * sprig; when all are right the card is collected and the sprig flowers.
 */
export function IdeaCardFlow({
  idea,
  book,
  overline,
  opening,
  pages,
  quiz,
  face,
  leave,
  next,
  finish,
  readMore,
  backdrops = [],
}: {
  idea: string;
  book: string;
  /** "Ruth · idea 3 of 10". */
  overline: string;
  /** The opening page: picture, title and what is ahead. */
  opening: ReactNode;
  /** Each page of reading. */
  pages: ReactNode[];
  quiz?: QuizView;
  /** The card collected at the end, when the idea has one. */
  face?: CardFaceDisplay;
  /** Where the close button and Escape go. */
  leave: string;
  next?: Step;
  /** After the last idea: the book. */
  finish: Step;
  /** The idea on one page, with its passage, sources and people. */
  readMore: string;
  /**
   * The painting or photo behind each page (opening first), shown faintly
   * across the screen behind the card on a wider screen.
   */
  backdrops?: (string | undefined)[];
}) {
  const questions = quiz?.questions ?? [];
  const P = pages.length;
  const Q = questions.length;
  const DONE = P + 1 + Q;
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"up" | "down">("up");
  const [answers, setAnswers] = useState<Answer[]>(() =>
    questions.map(() => ({ picked: null, tried: [], solved: false })),
  );
  // Sent back to a page from a question: the question to come back to.
  const [returnTo, setReturnTo] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const solved = answers.filter((a) => a.solved).length;
  const isPage = step <= P;
  const qi = step - P - 1;
  const done = step === DONE;

  // Behind the card: this page's picture; a question shows the page that
  // holds its answer; the opening's picture otherwise.
  const bgStep = isPage ? step : (questions[qi]?.page ?? 0);
  const bg = backdrops[bgStep] ?? backdrops[0];
  // The last two, so the new one fades in over the old.
  const [layers, setLayers] = useState<string[]>(bg ? [bg] : []);
  if (bg && layers.at(-1) !== bg) setLayers([...layers.slice(-1), bg]);

  // Empty on arrival, so the first segment fills in once the card is up.
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setArrived(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const router = useRouter();
  const keys = useRef<{ fwd: (() => void) | null; back: (() => void) | null }>({
    fwd: null,
    back: null,
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey
      )
        return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      const act =
        e.key === "ArrowRight"
          ? keys.current.fwd
          : e.key === "ArrowLeft"
            ? keys.current.back
            : null;
      if (!act) return;
      e.preventDefault();
      act();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    // Not on arrival: only when the reader moves through the idea.
    if (first.current) {
      first.current = false;
      return;
    }
    scroller.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (to: number) => {
    setDir(to >= step ? "up" : "down");
    setStep(to);
  };

  const answer = (q: number, choice: number) => {
    const question = questions[q];
    const ok = choice === question.answer;
    // The last right answer collects the card: this page celebrates it, so
    // the moments toast need not (it would also cover the controls).
    if (ok && face && answers.every((a, i) => i === q || a.solved))
      markSeen([`card:${idea}`]);
    recordQuizAnswer({
      quiz: quiz!.id,
      q: question.id,
      ...(quiz!.book ? { book: quiz!.book } : {}),
      ...(quiz!.idea ? { idea: quiz!.idea } : {}),
      choice,
      correct: ok,
    });
    setAnswers((all) =>
      all.map((a, i) =>
        i === q
          ? {
              picked: choice,
              tried: ok ? a.tried : [...a.tried, choice],
              solved: ok,
            }
          : a,
      ),
    );
  };

  const retry = (q: number) =>
    setAnswers((all) =>
      all.map((a, i) => (i === q ? { ...a, picked: null } : a)),
    );

  const review = (q: number, page: number) => {
    setReturnTo(P + 1 + q);
    retry(q);
    go(page);
  };

  // ---- the controls at the foot
  let back: ReactNode = null;
  let forward: ReactNode = null;
  // What the arrow keys do: the same as the buttons showing.
  let onForward: (() => void) | null = null;
  let onBack: (() => void) | null = null;
  const primary = (label: ReactNode, onClick: () => void) => {
    onForward = onClick;
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${FOCUS_PRIMARY} ml-auto whitespace-nowrap`}
      >
        {label}
        <ArrowRight aria-hidden className="size-4" />
      </button>
    );
  };
  const quiet = (label: string, onClick: () => void) => {
    onBack = onClick;
    return (
      <button type="button" onClick={onClick} className={FOCUS_QUIET}>
        <ArrowLeft aria-hidden className="size-4" />
        <span className="max-sm:sr-only">{label}</span>
      </button>
    );
  };

  if (isPage && returnTo !== null) {
    forward = primary("Back to the question", () => {
      const to = returnTo;
      setReturnTo(null);
      go(to);
    });
    if (step > 1) back = quiet("Previous page", () => go(step - 1));
  } else if (isPage) {
    if (step > 0) back = quiet("Previous page", () => go(step - 1));
    forward =
      step === 0
        ? primary("Start reading", () => go(1))
        : step < P
          ? primary("Next", () => go(step + 1))
          : Q > 0
            ? primary("Check your understanding", () => go(P + 1))
            : primary("Finish", () => go(DONE));
  } else if (!done) {
    back = quiet(qi === 0 ? "Back to the pages" : "Previous question", () =>
      go(step - 1),
    );
    if (answers[qi]?.solved)
      forward = primary(
        qi < Q - 1 ? "Next question" : face ? "Collect your card" : "Finish",
        () => go(step + 1),
      );
  } else {
    const to = next ?? finish;
    onForward = () => router.push(to.href);
    forward = (
      <Link
        href={to.href}
        rel={next ? "next" : undefined}
        className={`${FOCUS_PRIMARY} ml-auto min-w-0`}
      >
        <span className="truncate">
          {next ? (
            <>
              <span className="max-sm:hidden">Next: </span>
              {next.title}
            </>
          ) : (
            finish.title
          )}
        </span>
        <ArrowRight aria-hidden className="size-4 shrink-0" />
      </Link>
    );
    back = (
      <Link href={`/read/${book}#dive-in`} className={FOCUS_QUIET}>
        <ArrowLeft aria-hidden className="size-4" />
        <span className="max-sm:sr-only">Back to the deck</span>
      </Link>
    );
  }

  // ---- what is inside the frame
  let content: ReactNode;
  if (step === 0) content = opening;
  else if (isPage) content = pages[step - 1];
  else if (!done)
    content = (
      <QuestionPage
        quiz={quiz!}
        q={qi}
        total={Q}
        answer={answers[qi]}
        solved={solved}
        onPick={(c) => answer(qi, c)}
        onRetry={() => retry(qi)}
        onReview={(page) => review(qi, page)}
      />
    );
  else
    content = (
      <DonePage face={face} solved={solved} total={Q} readMore={readMore} />
    );

  const segments = DONE;
  const label = isPage
    ? step === 0
      ? "Opening"
      : `Page ${step} of ${P}`
    : done
      ? "Done"
      : `Question ${qi + 1} of ${Q}`;

  const fwdNow = onForward as (() => void) | null;
  const backNow = onBack as (() => void) | null;
  useEffect(() => {
    keys.current = { fwd: fwdNow, back: backNow };
  });

  return (
    <div className="-mx-6 flex min-h-dvh flex-col md:mx-0 md:items-center md:justify-center md:py-6">
      {layers.length > 0 && (
        <div
          aria-hidden
          className="idea-backdrop pointer-events-none fixed inset-0 -z-10 hidden overflow-hidden md:block"
        >
          {layers.map((src) => (
            <Image
              key={src}
              src={src}
              alt=""
              fill
              sizes="100vw"
              quality={60}
              className="object-cover"
            />
          ))}
        </div>
      )}
      <section
        aria-label={overline}
        className="flex h-dvh w-full flex-col overflow-hidden bg-page md:h-[min(86dvh,48rem)] md:max-w-[54rem] md:rounded-xl md:border md:border-rule md:bg-surface-raised md:shadow-raised"
      >
        <header className="shrink-0 px-4 pt-2 pb-3">
          <div className="flex items-center gap-2">
            <Link
              href={leave}
              aria-label="Close the idea"
              className="-ml-2 grid size-11 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <X aria-hidden className="size-5" />
            </Link>
            <p className="min-w-0 flex-1 truncate type-ui-caption text-ink-muted">
              {overline}
            </p>
            <p
              className="type-ui-caption text-ink-muted tabular-nums"
              aria-live="polite"
            >
              {label}
            </p>
          </div>
          <div
            role="progressbar"
            aria-label="Through the idea"
            aria-valuemin={0}
            aria-valuemax={segments}
            aria-valuenow={done ? segments : step + 1}
            className="mt-1 flex gap-1"
          >
            {Array.from({ length: segments }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1 flex-1 overflow-hidden rounded-full bg-rule",
                  i > P && "max-w-10",
                )}
              >
                {/* Fills left to right as the reader moves on. */}
                <span
                  className={cn(
                    "block h-full origin-left rounded-full bg-ink transition-transform duration-500 ease-out motion-reduce:transition-none",
                    arrived && (i <= step || done)
                      ? "scale-x-100"
                      : "scale-x-0",
                  )}
                />
              </span>
            ))}
          </div>
        </header>

        <div
          ref={scroller}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain [container:idea-card/size]"
        >
          <ReadTracker idea={idea} book={book}>
            <div
              key={step}
              data-dir={dir}
              className="idea-page px-5 pt-2 pb-8 sm:px-7 md:px-10 md:pt-4"
            >
              <h2 ref={heading} tabIndex={-1} className="sr-only">
                {label}
              </h2>
              {content}
            </div>
          </ReadTracker>
        </div>

        <nav
          aria-label="Through the idea"
          className="flex shrink-0 items-center gap-2 border-t border-rule px-4 py-3"
        >
          {back}
          {forward}
        </nav>
      </section>
    </div>
  );
}

function QuestionPage({
  quiz,
  q,
  total,
  answer,
  solved,
  onPick,
  onRetry,
  onReview,
}: {
  quiz: QuizView;
  q: number;
  total: number;
  answer: Answer;
  solved: number;
  onPick: (choice: number) => void;
  onRetry: () => void;
  onReview: (page: number) => void;
}) {
  const question = quiz.questions[q];
  const feedback = useRef<HTMLDivElement>(null);
  const { picked } = answer;
  const missed = picked !== null && !answer.solved;

  useEffect(() => {
    if (picked !== null) feedback.current?.focus({ preventScroll: false });
  }, [picked]);

  const stateOf = (i: number): ChoiceState => {
    if (answer.solved && i === question.answer) return "correct";
    if (i === picked || answer.tried.includes(i)) return "incorrect";
    return "idle";
  };
  const locked = (i: number) =>
    answer.solved || picked !== null || answer.tried.includes(i);

  return (
    <div className="mx-auto max-w-[36rem] pt-2">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="type-ui-overline text-ink-muted">
            Check your understanding
          </p>
          <p className="mt-2 font-reading text-[1.3125rem] leading-snug text-ink text-pretty">
            {question.prompt}
          </p>
        </div>
        {/* The sprig in a medallion: a leaf pair for each right answer. */}
        <div className="grid size-20 shrink-0 place-items-center rounded-full border border-rule bg-surface-sunken">
          <GrowingSprig grown={solved / total} bloom={false} size={60} />
        </div>
      </div>
      <ul className="mt-5 space-y-2">
        {question.choices.map((c, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={locked(i)}
              onClick={() => onPick(i)}
              className="block w-full cursor-pointer rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-default"
            >
              <QuizChoice label={c} letter={LETTERS[i]} state={stateOf(i)} />
            </button>
          </li>
        ))}
      </ul>
      <div
        ref={feedback}
        tabIndex={-1}
        aria-live="polite"
        className="outline-none"
      >
        {answer.solved && (
          <div className="mt-5 border-t border-rule pt-4 font-ui">
            <p className="text-sm font-semibold">That&apos;s right.</p>
            <p className="mt-1 text-[0.9375rem] leading-relaxed">
              {question.explanation}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              See {question.refLabel}
            </p>
          </div>
        )}
        {missed && (
          <div className="mt-5 border-t border-rule pt-4 font-ui">
            <p className="text-sm font-semibold">Not quite.</p>
            <p className="mt-1 text-[0.9375rem] leading-relaxed">
              {question.page
                ? `Page ${question.page} has the answer. Have another look, then try again.`
                : "Have another think, then try again."}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {question.page && (
                <button
                  type="button"
                  onClick={() => onReview(question.page!)}
                  className="inline-flex min-h-10 items-center gap-2 rounded-pill border border-ink px-4 type-ui-label text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <ArrowLeft aria-hidden className="size-4" />
                  Go back to page {question.page}
                </button>
              )}
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex min-h-10 items-center gap-2 rounded-pill border border-rule-strong px-4 type-ui-label text-ink hover:border-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <RotateCcw aria-hidden className="size-4" />
                Try again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DonePage({
  face,
  solved,
  total,
  readMore,
}: {
  face?: CardFaceDisplay;
  solved: number;
  total: number;
  readMore: string;
}) {
  // The flower opens a moment after the page arrives.
  const [bloom, setBloom] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setBloom(true), 120);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="mx-auto flex max-w-[36rem] flex-col items-center pt-4 text-center">
      <GrowingSprig
        grown={total ? solved / total : 1}
        bloom={bloom}
        size={112}
      />
      <p className="mt-3 type-ui-overline text-ink-muted">
        {face ? "Card collected" : "Idea finished"}
      </p>
      <p className="mt-1 font-reading text-[1.375rem] leading-snug text-ink">
        {face
          ? total === 1
            ? "You got the question right."
            : `All ${total} questions right.`
          : "You've read every page."}
      </p>
      {face && (
        <CollectibleCard
          face={face}
          collected
          heading="h3"
          className="mt-5 w-full max-w-sm text-left"
        />
      )}
      <Link
        href={readMore}
        className="mt-5 type-ui-label text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink"
      >
        Read more: the whole idea on one page, with its passage
      </Link>
    </div>
  );
}
