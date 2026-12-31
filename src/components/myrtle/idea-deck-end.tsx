"use client";
/**
 * The slides a key idea's deck ends on (IdeaCardFlow): where next once its
 * card is won, the pages still unread when some were skipped, and the card
 * again after its questions. Each is laid out as the invitation to read the
 * chapter is (DeckInvitation): one filled button, anything else a quiet link.
 * The ways on are in the slide, never in the bar at the foot (Rob,
 * 2026-12-31: "the buttons to go to next idea or take the quiz should just be
 * in the slide itself").
 */
import Link from "@/components/myrtle/link";
import { ArrowLeft, ArrowRight, FileText } from "lucide-react";
import { useEffect, useState, type ReactNode, type Ref } from "react";
import { ReadRing, UnreadList, type Unread } from "@/components/path/read-ring";
import { FixedFace } from "@/components/progress/card-face";
import { DeckBack } from "@/components/progress/deck-card";
import { CardMark } from "@/components/progress/marks";
import type { CardFaceDisplay } from "@/lib/card-faces";
import { curl } from "@/lib/curly";
import { Button, ButtonLink } from "./button";
import { GrowingSprig } from "./growing-sprig";
import { DeckInvitation } from "./idea-page-parts";

/** Where the deck leads: the next idea, or its book after the last. */
export type Step = { href: string; title: string };

type Onward = {
  next?: Step;
  /** After the last idea: the book. */
  finish: Step;
};

const QUIET =
  "inline-flex min-h-11 items-center gap-1.5 type-ui-label text-pretty text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus";

/** The way on beside a filled button: its title whole, wrapping if long. */
const OnwardLink = ({ next, finish }: Onward) => (
  <Link
    href={(next ?? finish).href}
    rel={next && "next"}
    data-choice="onward"
    className={`${QUIET} max-w-[26rem]`}
  >
    <span className="text-balance">
      <span className="link-underline">
        {next ? `Next idea: ${next.title}` : finish.title}
      </span>
      {/* in the line, so it follows the last word when a title wraps */}
      {"\u00a0"}
      <ArrowRight aria-hidden className="inline size-4 align-text-bottom" />
    </span>
  </Link>
);

/** The way on as the one filled button; the line above it names the idea. */
const OnwardButton = ({ next, finish }: Onward) => (
  <ButtonLink
    href={(next ?? finish).href}
    rel={next && "next"}
    data-choice="onward"
    className="max-sm:w-full"
  >
    {next ? "Read the next idea" : finish.title}
    <ArrowRight aria-hidden className="size-4" />
  </ButtonLink>
);

/** What the line above `OnwardButton` says of where it goes. */
const upNext = (next?: Step) =>
  next
    ? ` Next is “${next.title}${/[.?!]$/.test(next.title) ? "" : "."}”`
    : " That was the last idea.";

/** The reader's own card, small, with its diamond. */
const SmallCard = ({
  face,
  answered,
}: {
  face: CardFaceDisplay;
  answered: boolean;
}) => (
  <span className="relative block h-fit w-fit">
    <span aria-hidden className="pointer-events-none">
      <FixedFace face={face} width={120} scene={false} verse={false} />
    </span>
    <CardMark scholar={answered} />
  </span>
);

/**
 * Where next, once the card is the reader's: level it up with its questions,
 * or go on. It is drawn before the celebration opens over it, and nothing on
 * it moves when that closes.
 */
export function ForkSlide({
  heading,
  face,
  answered,
  left,
  total,
  onQuestions,
  next,
  finish,
  readMore,
}: Onward & {
  heading: Ref<HTMLHeadingElement>;
  face: CardFaceDisplay;
  /** Every question answered right already, so there is no level to climb. */
  answered: boolean;
  /** The questions not yet answered right. */
  left: number;
  total: number;
  onQuestions: () => void;
  readMore: string;
}) {
  const ask =
    left < total
      ? `the ${left} left`
      : total === 1
        ? "its question"
        : `its ${total} questions`;
  return (
    <div data-deck-fork>
      <DeckInvitation
        mark={<SmallCard face={face} answered={answered} />}
        level="h2"
        heading={heading}
        title="Where next?"
        line={
          answered
            ? `“${curl(face.title)}” is leveled up.${upNext(next)}`
            : `You earned this card by reading. It is in your ${face.bookTitle} deck.`
        }
      >
        <div className="mt-(--space-5) flex w-full flex-col items-center gap-(--space-2)">
          {answered ? (
            <>
              <OnwardButton next={next} finish={finish} />
              <button
                type="button"
                onClick={onQuestions}
                data-choice="questions"
                className={`${QUIET} cursor-pointer`}
              >
                <span className="link-underline">
                  Answer its questions again
                </span>
              </button>
            </>
          ) : (
            <>
              <Button
                onClick={onQuestions}
                data-choice="questions"
                className="max-sm:w-full"
              >
                Level up your card: answer {ask}
              </Button>
              <OnwardLink next={next} finish={finish} />
            </>
          )}
          <OnePage href={readMore} />
        </div>
      </DeckInvitation>
    </div>
  );
}

/**
 * Pages were skipped, so the card still waits: how many are read, the way
 * back to the first that isn't, and each of the others.
 */
export function SkippedSlide({
  heading,
  book,
  read,
  rows,
  first,
  next,
  finish,
}: Onward & {
  heading: Ref<HTMLHeadingElement>;
  book: string;
  /** Each page of the deck, read or not. */
  read: boolean[];
  rows: Unread[];
  /** The first page not read, counted from 1. */
  first: number;
}) {
  const had = read.filter(Boolean).length;
  return (
    <div data-pages-left>
      <DeckInvitation
        mark={
          <ReadRing
            marks={read.map((r) => ({ quiz: false, read: r }))}
            label={`The card, not yet earned. ${had} of ${read.length} pages read.`}
          >
            <DeckBack book={book} width={88} />
          </ReadRing>
        }
        level="h2"
        heading={heading}
        title="Your card is waiting"
        line={`You have read ${had} of ${read.length} pages. The card is yours when you have read them all.`}
      >
        <Button className="mt-(--space-5) max-sm:w-full" onClick={rows[0].go}>
          {/* it goes back through the deck, never on */}
          <ArrowLeft aria-hidden className="size-4" />
          Go back to page {first}
        </Button>
        <div className="flex w-full max-w-[32rem] flex-col items-center gap-(--space-3)">
          <UnreadList rows={rows} />
          <OnwardLink next={next} finish={finish} />
        </div>
      </DeckInvitation>
    </div>
  );
}

/** After the questions, or an idea with none: the card, and the way on. */
export function DonePage({
  face,
  solved,
  total,
  leveled,
  next,
  finish,
  readMore,
}: Onward & {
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
  const did =
    total === 0
      ? "You've read every page."
      : total === 1
        ? "You got the question right."
        : `All ${total} questions right.`;
  const mark: ReactNode = (
    <span className="flex items-end gap-(--space-4)">
      {face && <SmallCard face={face} answered={total > 0} />}
      <GrowingSprig
        grown={total ? solved / total : 1}
        bloom={bloom}
        size={112}
      />
    </span>
  );
  return (
    <DeckInvitation
      mark={mark}
      level="h2"
      title={
        leveled ? "Card leveled up" : face ? "Card collected" : "Idea finished"
      }
      line={did + upNext(next)}
    >
      <div className="mt-(--space-5) flex w-full flex-col items-center gap-(--space-2)">
        <OnwardButton next={next} finish={finish} />
        <OnePage href={readMore} />
      </div>
    </DeckInvitation>
  );
}

/** The idea on one page, with its passage, sources and people. */
const OnePage = ({ href }: { href: string }) => (
  <Link href={href} className={QUIET}>
    <FileText aria-hidden className="size-4" />
    <span className="link-underline">Read on one page</span>
  </Link>
);
