"use client";
import { ideaHref } from "@/lib/idea-href";
import Link from "@/components/myrtle/link";
import { useRouter } from "./nav-skeleton";
import { useCameFrom } from "@/components/shell/came-from";
import { ArrowLeft, ArrowRight, FileText, RotateCcw } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { CARD_TURN_MS } from "@/components/progress/deck-card";
import { cardMomentKey } from "@/components/progress/moments";
import { Nudge, type QuizView } from "@/components/progress/quiz";
import { QuestionVoicesProvider } from "@/components/progress/question-voices";
import { ReadTracker } from "@/components/progress/reading";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { useProgress } from "@/lib/progress/hooks";
import {
  collectedCards,
  latestAnswers,
  questionKey,
} from "@/lib/progress/rules";
import { cn } from "@/lib/cn";
import { markSeen, recordQuizAnswer, takeCard } from "@/lib/progress/store";
import { unreadPages, type DeckPlace } from "@/lib/idea-deck";
import { useReadMark } from "@/lib/progress/use-read-mark";
import { buttonClass, type ButtonVariant } from "@/components/myrtle/button";
import { ReturnFrame } from "@/components/path/return-bar";
import { useChoiceKeys } from "@/lib/choice-keys";
import { FocusCard } from "./focus-card";
import type { Backdrop } from "./art-swap";
import { BookStamp } from "./book-stamp";
import { GrowingSprig } from "./growing-sprig";
import { CardPagesContext } from "./card-pages";
import { markRows } from "./footnote";
import { QuizChoice, type ChoiceState } from "./quiz-choice";
import { QuestionPlayer } from "./question-player";
import { useAskable } from "@/lib/question-reader";
import type { QuestionVoices } from "@/lib/question-voices";
import { nextNudge, nextRight, RIGHT } from "@/lib/quiz-lines";
import { useReadQuestions } from "@/lib/prefs";

type Step = { href: string; title: string };
export type DeckPage = DeckPlace & {
  content: ReactNode;
  /** The page sends the reader elsewhere (the chapter): its own button is the
   * filled one, and the way on is outlined. */
  invites?: boolean;
};
type Answer = {
  picked: number | null;
  tried: number[];
  solved: boolean;
  /** What was said to the last pick, by its place in its pool. */
  line: number;
};

const LETTERS = "ABCDE";
const BLANK: Answer = { picked: null, tried: [], solved: false, line: 0 };

/**
 * A key idea read as one card, a page at a time, in the manner of Deepstash.
 * The frame stays put: the close button and a segmented progress bar at the
 * top, the controls at the foot; only what is inside changes. The opening
 * page, then each page of reading (a picture and a paragraph or two), the
 * idea's verses, the invitation to read the chapter and its sources
 * (lib/idea-deck.ts) slide up into place; going back slides down. The page
 * shown is in the address (#verses), so the reader's way back from the
 * chapter lands on it (ReturnFrame). Then the questions, one at a time:
 * a miss gives a nudge, and offers to go back to the page that explains it,
 * then to try again, and never shows the answer; read aloud from the foot bar
 * where they are voiced (questions-read-aloud). Each right answer unfurls leaves on a myrtle
 * sprig, which flowers when all are right.
 * The card comes before the questions: once every page is read it is the
 * reader's, whatever their mode, with nothing to tap (Rob, 2026-12-29:
 * "don't ask just give it them"). It turns over on a page of its own, its
 * diamond open until the questions, offered there, are answered right.
 */
export function IdeaCardFlow({
  idea,
  book,
  bookTitle,
  title,
  overline,
  opening,
  pages,
  quiz,
  face,
  leave,
  next,
  finish,
  readMore,
  sourcesPage,
  backdrops = [],
  voices,
}: {
  idea: string;
  book: string;
  /** The book's name, on the Explorer stamp the questions ink in. */
  bookTitle: string;
  /** The idea's title: what the way back from the Bible is called. */
  title: string;
  /** "Ruth · idea 3 of 10". */
  overline: string;
  /** The opening page: the passage, title, opening line and picture. */
  opening: ReactNode;
  /** Each page to read, in order. */
  pages: DeckPage[];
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
  /** Which of `pages` (counted from 1) lists the sources, for footnotes to
   * turn to (idea-inline-sources). */
  sourcesPage?: number;
  /**
   * The painting or photo behind each page (opening first), shown faintly
   * across the screen behind the card on a wider screen.
   */
  backdrops?: (Backdrop | undefined)[];
  /** The questions read aloud, where they are voiced. */
  voices?: QuestionVoices;
}) {
  const leaveTo = useCameFrom(leave);
  const questions = quiz?.questions ?? [];
  const P = pages.length;
  const Q = questions.length;
  // After the pages: the card (when there is one to earn), the questions, the
  // end.
  const hasCard = !!face && Q > 0;
  const CARD = hasCard ? P + 1 : null;
  const ASK = hasCard ? P + 2 : P + 1;
  const DONE = ASK + Q;
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<"up" | "down">("up");
  // A footnote turned to the Sources page: the rows to show there (a run
  // of cites, 7-12, shows all of them).
  const [row, setRow] = useState<string[] | null>(null);
  const [answers, setAnswers] = useState<Answer[]>(() =>
    questions.map(() => BLANK),
  );
  // Sent back to a page from a question: the question to come back to.
  const [returnTo, setReturnTo] = useState<number | null>(null);
  // The card page was reached with the card just earned: it turns over there.
  const [turning, setTurning] = useState(false);
  // Its last question was answered right in this sitting.
  const [leveled, setLeveled] = useState(false);
  const progress = useProgress();
  const scroller = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const solved = answers.filter((a) => a.solved).length;
  const isPage = step <= P;
  const onCard = step === CARD;
  const qi = step - ASK;
  const done = step === DONE;

  // Each page of reading gets its read mark, as a Path stop's slides do
  // (idea-card-needs-every-card-read): on screen long enough to read it.
  const pageKey = (page: number) => pages[page - 1].mark;
  const page = useRef<HTMLDivElement>(null);
  const seen = progress?.seen;
  useReadMark(isPage && step > 0 ? pageKey(step) : null, () => page.current, {
    read: isPage && step > 0 && !!seen?.[pageKey(step)],
  });

  // Behind the card: this page's picture; a question shows the page that
  // holds its answer; the opening's picture otherwise.
  const bgStep = isPage ? step : (questions[qi]?.page ?? 0);
  const bg = backdrops[bgStep] ?? backdrops[0];
  const router = useRouter();

  // Open on the page the address names (#chapter), before it is painted.
  const ids = pages.map((p) => p.id).join(" ");
  useLayoutEffect(() => {
    const fromHash = () => {
      const at = ids.split(" ").indexOf(location.hash.slice(1));
      if (at >= 0) setStep(at + 1);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [ids]);

  useEffect(() => {
    // Not on arrival: only when the reader moves through the idea.
    if (first.current) {
      first.current = false;
      return;
    }
    scroller.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
    // the rows' own highlight, as a jump in a page's list gets (:target)
    if (row) markRows(row)?.scrollIntoView({ block: "center" });
  }, [step, row]);

  const go = (to: number, anchor?: string | string[]) => {
    setDir(to >= step ? "up" : "down");
    setRow(anchor === undefined ? null : [anchor].flat());
    setStep(to);
    const id = pages[to - 1]?.id;
    history.replaceState(
      history.state,
      "",
      id ? `#${id}` : location.pathname + location.search,
    );
  };

  const readQuestions = useReadQuestions();
  const answer = (q: number, choice: number, line: number) => {
    const question = questions[q];
    const ok = choice === question.answer;
    // The last right answer levels the card up: the end celebrates it, so
    // the moments toast need not (it would also cover the controls).
    if (ok && hasCard && answers.every((a, i) => i === q || a.solved)) {
      markSeen([cardMomentKey(idea)]);
      if (card?.explorer) setLeveled(true);
    }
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
              line,
            }
          : a,
      ),
    );
  };

  const retry = (q: number) =>
    setAnswers((all) =>
      all.map((a, i) => (i === q ? { ...a, picked: null } : a)),
    );

  // The card as the reader holds it: earned by reading (`explorer`), or with
  // every question answered.
  const card =
    progress && quiz && hasCard
      ? collectedCards(progress, {
          books: [
            {
              id: book,
              title: bookTitle,
              ideas: [idea],
              questions: [],
              cards: [
                {
                  idea,
                  quiz: quiz.id,
                  questions: quiz.questions.map((q) => q.id),
                },
              ],
            },
          ],
        })[0]
      : undefined;
  const latest = progress && latestAnswers(progress.answers);
  /** Which questions stand answered right, from any sitting. */
  const right = questions.map(
    (q) => !!latest?.get(questionKey(quiz!.id, q.id))?.correct,
  );
  // The card waits for every page before the one shown to be read, and the
  // questions wait with it (Rob, 2026-12-25: "same for the card on an idea
  // deck"). Moving on from the last page reads it. A card already had asks
  // nothing.
  const unread = seen ? unreadPages(pages, seen) : [];
  const toEarn = hasCard && !!progress && !card;
  const pagesLeft = toEarn ? unread.filter((n) => !(isPage && n === step)) : [];
  const readFirst = pagesLeft[0];
  // Every page read, now or before cards came this way: it is theirs. Until
  // its own page shows it, its toast waits (heldDeck, moments.ts).
  const earned = toEarn && !!seen && unread.length === 0;
  useEffect(() => {
    if (earned) takeCard(idea);
  }, [earned, idea]);
  const unshown = !!card && !!seen && !(cardMomentKey(idea) in seen);
  // The bar at the top fills a page once it is read, not for being passed, so
  // one skipped shows as a gap, as on a Path stop. Only until the card is
  // earned and shown; after that it fills up to the page on screen.
  const filled = (i: number) =>
    i === 0
      ? step > 0
      : i <= P
        ? !!seen?.[pageKey(i)]
        : !!answers[i - ASK]?.solved;
  /** Leaving the last page forward: it counts as read. */
  const leaveLast = () => {
    if (isPage && step === P && P > 0) markSeen([pageKey(P)]);
  };
  /** On from the last page: to the card, or straight to the questions. */
  const toCard = () => {
    leaveLast();
    setTurning(toEarn || unshown);
    go(P + 1);
  };
  /** Into the questions, at the first not yet answered right. */
  const levelUp = () => {
    const known = answers.map((a, i) => a.solved || right[i]);
    setAnswers((all) =>
      all.map((a, i) =>
        known[i] && !a.solved
          ? { ...BLANK, picked: questions[i].answer, solved: true }
          : a,
      ),
    );
    go(ASK + Math.max(0, known.indexOf(false)));
  };
  const askAgain = () => {
    setAnswers(questions.map(() => BLANK));
    go(ASK);
  };
  /** Where the idea leads: the next one, or back to the book. */
  const to = next ?? finish;
  const onward = (variant: ButtonVariant, className?: string) => (
    <Link
      href={to.href}
      rel={next ? "next" : undefined}
      className={cn(buttonClass(variant), "min-w-0 max-w-full", className)}
    >
      <span className="truncate">
        {next ? (
          <>
            Next idea
            <span className="max-sm:sr-only">: {next.title}</span>
          </>
        ) : (
          finish.title
        )}
      </span>
      <ArrowRight aria-hidden className="size-4 shrink-0" />
    </Link>
  );
  const review = (q: number, page: number) => {
    setReturnTo(ASK + q);
    retry(q);
    go(page);
  };

  // ---- the controls at the foot
  let back: ReactNode = null;
  let forward: ReactNode = null;
  // What the arrow keys do: the same as the buttons showing.
  let onForward: (() => void) | null = null;
  let onBack: (() => void) | null = null;
  const look: ButtonVariant =
    isPage && pages[step - 1]?.invites ? "secondary" : "primary";
  const primary = (
    label: ReactNode,
    onClick: () => void,
    className?: string,
  ) => {
    onForward = onClick;
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          buttonClass(look),
          "ml-auto whitespace-nowrap",
          className,
        )}
      >
        {label}
        <ArrowRight aria-hidden className="size-4" />
      </button>
    );
  };
  const quiet = (label: string, onClick: () => void, className?: string) => {
    onBack = onClick;
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          buttonClass("quiet"),
          "shrink-0 whitespace-nowrap",
          className,
        )}
      >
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
    // on a phone the count of pages read stands above the way on: Back lines
    // up with the button, not with the two together
    const countAbove = step === P && Q > 0 && readFirst;
    if (step > 0)
      back = quiet(
        "Previous page",
        () => go(step - 1),
        countAbove ? "max-sm:self-end" : undefined,
      );
    forward =
      step === 0 ? (
        primary("Start reading", () => go(1))
      ) : step < P ? (
        primary("Next", () => go(step + 1))
      ) : Q > 0 ? (
        readFirst ? (
          // the card waits for the pages: the one filled action goes back to
          // the first page not read, and says so, the reason quiet above it.
          // It isn't the way on, so the forward key does nothing here
          // (idea-deck-unread-button)
          <div className="ml-auto flex min-w-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
            <p
              data-pages-left
              className="text-right type-ui-caption text-pretty text-ink-muted sm:max-w-56"
            >
              To earn the card, read the pages you skipped: {P - unread.length}{" "}
              of {P} read.
            </p>
            <button
              type="button"
              onClick={() => go(readFirst)}
              className={`${buttonClass()} ml-auto whitespace-nowrap`}
            >
              <ArrowLeft aria-hidden className="size-4" />
              Back to page {readFirst}
            </button>
          </div>
        ) : (
          primary("Next", toCard)
        )
      ) : (
        primary("Finish", () => go(DONE))
      );
  } else if (onCard) {
    back = quiet("Previous page", () => go(P));
    // On a phone the filled one has a line to itself, over Back and the quiet
    // one (inline-sources-phone-fixes).
    const row = "max-sm:order-first max-sm:w-full";
    const left = right.filter((ok) => !ok).length;
    if (card && !card.explorer) {
      onForward = () => router.push(to.href);
      forward = (
        <>
          <button
            type="button"
            onClick={askAgain}
            className={`${buttonClass("quiet")} ml-auto whitespace-nowrap`}
          >
            Answer its questions again
          </button>
          {onward("primary", row)}
        </>
      );
    } else
      forward = (
        <>
          {onward("quiet", "ml-auto max-sm:flex-1 max-sm:justify-end")}
          {primary(
            `Level up your card: ${
              left < Q
                ? `${left} ${left === 1 ? "question" : "questions"} left`
                : Q === 1
                  ? "answer its question"
                  : `answer its ${Q} questions`
            }`,
            levelUp,
            cn(row, "sm:ml-0"),
          )}
        </>
      );
  } else if (!done) {
    back = quiet(
      qi > 0
        ? "Previous question"
        : hasCard
          ? "Back to the card"
          : "Back to the pages",
      () => go(step - 1),
    );
    if (answers[qi]?.solved)
      forward = primary(
        qi < Q - 1 ? "Next question" : hasCard ? "See your card" : "Finish",
        () => go(step + 1),
      );
  } else {
    onForward = () => router.push(to.href);
    forward = <div className="ml-auto flex min-w-0">{onward("primary")}</div>;
    back = (
      <Link href={`/read/${book}#stories`} className={buttonClass("quiet")}>
        <ArrowLeft aria-hidden className="size-4" />
        <span className="max-sm:sr-only">Back to the book</span>
      </Link>
    );
  }

  // ---- what is inside the frame
  let content: ReactNode;
  if (step === 0) content = opening;
  else if (isPage) content = pages[step - 1].content;
  else if (onCard)
    content = (
      <CardPage
        idea={idea}
        face={face!}
        answered={!!card && !card.explorer}
        total={Q}
        turning={turning}
        readMore={readMore}
      />
    );
  else if (!done)
    content = (
      <QuestionPage
        bookTitle={bookTitle}
        quiz={quiz!}
        q={qi}
        total={Q}
        answer={answers[qi]}
        solved={solved}
        onPick={(c, line) => answer(qi, c, line)}
        onRetry={() => retry(qi)}
        onReview={(page) => review(qi, page)}
      />
    );
  else
    content = (
      <DonePage
        face={face}
        solved={solved}
        total={Q}
        leveled={leveled}
        readMore={readMore}
      />
    );

  const segments = DONE;
  const where = isPage
    ? step === 0
      ? "Opening"
      : `Page ${step} of ${P}`
    : onCard
      ? "Your card"
      : done
        ? "Done"
        : `Question ${qi + 1} of ${Q}`;
  // A phone's top bar keeps its room for the title: the progress dashes
  // already show where the reader is, so the words are for screen readers.
  const label = <span className="max-sm:sr-only">{where}</span>;

  return (
    <FocusCard
      label={overline}
      caption={overline}
      status={label}
      deck={book}
      leave={{ href: leaveTo, label: "Close the idea" }}
      progress={{
        count: segments,
        at: step,
        label: "Through the idea",
        shortFrom: P + 1,
        read: toEarn || unshown ? filled : undefined,
      }}
      backdrop={bg}
      onForward={onForward}
      onBack={onBack}
      scroller={scroller}
      footer={
        <div
          className={cn(
            "flex w-full min-w-0 items-center gap-2",
            onCard && "max-sm:flex-wrap",
          )}
        >
          {back}
          {quiz && voices && readQuestions && (
            <QuestionPlayer
              root={page}
              label={overline}
              ask={
                qi >= 0 && !done
                  ? voices.asked[`${quiz.id}/${questions[qi].id}`]?.ask
                  : undefined
              }
            />
          )}
          {forward}
        </div>
      }
    >
      <ReadTracker idea={idea} book={book}>
        <CardPagesContext value={{ go, sources: sourcesPage }}>
          <ReturnFrame
            page={
              ideaHref(book, idea) +
              (isPage && step > 0 ? `#${pages[step - 1].id}` : "")
            }
            title={title}
          >
            <div
              key={step}
              ref={page}
              data-dir={dir}
              className="idea-page px-5 pt-2 pb-8 sm:px-7 md:px-10 md:pt-4"
            >
              <h2 ref={heading} tabIndex={-1} className="sr-only">
                {where}
              </h2>
              <QuestionVoicesProvider voices={voices}>
                {content}
              </QuestionVoicesProvider>
            </div>
          </ReturnFrame>
        </CardPagesContext>
      </ReadTracker>
    </FocusCard>
  );
}

function QuestionPage({
  bookTitle,
  quiz,
  q,
  total,
  answer,
  solved,
  onPick,
  onRetry,
  onReview,
}: {
  bookTitle: string;
  quiz: QuizView;
  q: number;
  total: number;
  answer: Answer;
  solved: number;
  onPick: (choice: number, line: number) => void;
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
  const root = useRef<HTMLDivElement>(null);
  const pickedAloud = useAskable(root, {
    id: `${quiz.id}/${question.id}`,
    solved: answer.solved,
    current: true,
  });
  const pick = (i: number) => {
    if (locked(i)) return;
    const ok = i === question.answer;
    const line = ok ? nextRight() : nextNudge();
    pickedAloud(ok, line);
    onPick(i, line);
  };
  useChoiceKeys(root, question.choices.length, pick);

  return (
    <div ref={root} className="mx-auto max-w-[36rem] pt-2">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="type-kicker text-ink">Check your understanding</p>
          <p
            data-prompt
            className="mt-2 font-reading text-[1.3125rem] leading-snug text-ink text-pretty"
          >
            {question.prompt}
          </p>
        </div>
        {/* The book's Explorer stamp, grey and faint at the start, inking in
            with each right answer (Rob, 2026-12-11). */}
        <div
          aria-hidden
          className="size-20 shrink-0 transition-[filter] duration-500 motion-reduce:transition-none"
          style={{
            filter: `grayscale(${1 - solved / total}) opacity(${0.35 + 0.65 * (solved / total)})`,
          }}
        >
          <BookStamp book={bookTitle} disc size={80} />
        </div>
      </div>
      <ul className="mt-5 space-y-2">
        {question.choices.map((c, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={locked(i)}
              onClick={() => pick(i)}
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
            <p data-said-line className="text-sm font-semibold">
              {RIGHT[answer.line]}
            </p>
            <p data-why className="mt-1 text-base leading-relaxed">
              {question.explanation}
            </p>
            {question.refLabel && (
              <p className="mt-2 text-sm text-ink-muted">
                See {question.refLabel}
              </p>
            )}
          </div>
        )}
        {missed && (
          <div className="mt-5 border-t border-rule pt-4 font-ui">
            <Nudge line={answer.line} />
            <div className="mt-3 flex flex-wrap gap-2">
              {question.page && (
                <button
                  type="button"
                  onClick={() => onReview(question.page!)}
                  className={buttonClass()}
                >
                  <ArrowLeft aria-hidden className="size-4" />
                  Go back to page {question.page}
                </button>
              )}
              <button
                type="button"
                onClick={onRetry}
                className={buttonClass("secondary")}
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

/** The card, theirs for reading every page: its back, then turned over. */
function CardPage({
  idea,
  face,
  answered,
  total,
  turning,
  readMore,
}: {
  idea: string;
  face: CardFaceDisplay;
  /** Every question answered right already, so there is no level to climb. */
  answered: boolean;
  total: number;
  /** Just earned: it turns over here, the once. */
  turning: boolean;
  readMore: string;
}) {
  // This page is the card's celebration, so no toast follows; a deck's new
  // level waits until it has turned.
  useEffect(() => {
    const shown = () => markSeen([cardMomentKey(idea)]);
    const t = window.setTimeout(shown, turning ? CARD_TURN_MS : 0);
    // Leaving early counts as seen; React's development replay of this effect,
    // in the same breath as the first, doesn't.
    let here = false;
    const settled = window.setTimeout(() => (here = true), 0);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(settled);
      if (here) shown();
    };
  }, [idea, turning]);
  return (
    <EndPage
      kicker="Card collected"
      line={answered ? allRight(total) : "You earned it by reading every page."}
      readMore={readMore}
    >
      <CollectibleCard
        face={face}
        collected
        explorer={!answered}
        captioned={false}
        turnsUp={turning}
        heading="h3"
        width={300}
        link={false}
        className="mt-5 text-left"
      />
    </EndPage>
  );
}

const allRight = (total: number) =>
  total === 1 ? "You got the question right." : `All ${total} questions right.`;

function DonePage({
  face,
  solved,
  total,
  leveled,
  readMore,
}: {
  face?: CardFaceDisplay;
  solved: number;
  total: number;
  /** The last question just raised the card. */
  leveled: boolean;
  readMore: string;
}) {
  // The flower opens a moment after the page arrives.
  const [bloom, setBloom] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setBloom(true), 120);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <EndPage
      above={
        <GrowingSprig
          grown={total ? solved / total : 1}
          bloom={bloom}
          size={112}
        />
      }
      kicker={
        leveled ? "Card leveled up" : face ? "Card collected" : "Idea finished"
      }
      line={total ? allRight(total) : "You've read every page."}
      readMore={readMore}
    >
      {face && (
        <CollectibleCard
          face={face}
          collected
          heading="h3"
          width={300}
          link={false}
          className="mt-5 text-left"
        />
      )}
    </EndPage>
  );
}

/** What the card's page and the last page share. */
function EndPage({
  above,
  kicker,
  line,
  readMore,
  children,
}: {
  above?: ReactNode;
  kicker: string;
  line: string;
  readMore: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-[36rem] flex-col items-center pt-4 text-center">
      {above}
      <p className={cn("type-kicker text-ink", above && "mt-3")}>{kicker}</p>
      <p className="mt-1 font-reading text-[1.375rem] leading-snug text-ink text-balance">
        {line}
      </p>
      {children}
      <Link
        href={readMore}
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 type-ui-label text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
      >
        <FileText aria-hidden className="size-4" />
        <span className="link-underline">Read on one page</span>
      </Link>
    </div>
  );
}
