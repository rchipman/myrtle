"use client";
import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import { BookOpenCheck, Check, Headphones } from "lucide-react";
import { BookAward, type SealTier } from "@/components/myrtle/book-stamp";
import { Button } from "@/components/myrtle/button";
import { ReturnButton } from "@/components/path/return-bar";
import { Flower } from "@/components/myrtle/brand";
import { GuidedReflection } from "@/components/bible/guided-reflection";
import type { GuidedSet } from "@/lib/content/reflection-sets";
import { useProgress } from "@/lib/progress/hooks";
import {
  arcReflectionKey,
  bookReflectionKey,
  booksReflectedOn,
  chapterWays,
  chaptersRead,
  reflectedSessions,
  wroteUnder,
} from "@/lib/progress/rules";
import {
  bookTestStanding,
  TIER_LABEL,
  type ChapterQuizRef,
} from "@/lib/progress/chapters";
import { markChapter, markOpened } from "@/lib/progress/store";
import { useEffect, type ReactNode } from "react";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";
import { ProgressBar } from "@/components/myrtle/progress-bar";

/** One arc of a long book: its chapters, its bookmark's title and question. */
type Art = { src: string; focus: number };

export type ArcMark = {
  art?: Art;
  from: number;
  to: number;
  title: string;
  reflect: string;
  /** Its guided questions, where written (content/reflections). */
  guided?: GuidedSet;
  /** False for an arc with questions but no bookmark: no stamp on its card. */
  award?: boolean;
};

export type ChapterDoneProps = {
  /** The book's slug ("1-samuel"), as chapter marks and bookmarks name it. */
  book: string;
  name: string;
  chapter: number;
  chapters: number;
  /** The book's bookmark: its title and closing question. */
  mark?: { title: string; reflect: string; art?: Art; guided?: GuidedSet };
  /** Bookmarks for the book's arcs, in order, where it is long enough to have them. */
  arcs?: ArcMark[];
  /**
   * The book's chapter quizzes, when every chapter has one: its bookmark is
   * then earned by the chapter questions and the book test (chapters.ts).
   */
  test?: ChapterQuizRef[];
  /** The book's sketch, a band across the top of the card; gone with AI art off. */
  sketch?: string;
  /** The chapter's questions, in the same card (Rob, 2026-12-10: "lets combine these cards"). */
  children?: ReactNode;
};

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

const LINK = "link-underline";

/**
 * The foot of a chapter: mark it read (or undo) and see how far through the
 * book, and through the arc this chapter belongs to, the reader is. When an
 * arc's chapters are all read, its bookmark asks for a short reflection;
 * when the whole book is read, the book's bookmark asks for a closing one.
 * Nothing shows until the browser's progress has loaded.
 */
export function ChapterDone({
  arcs = [],
  test,
  sketch,
  children,
  ...p
}: ChapterDoneProps) {
  const progress = useProgress();
  const { book, chapter } = p;
  useEffect(() => markOpened(book, chapter), [book, chapter]);
  if (!progress) return <div className="min-h-11" />;
  const read = chaptersRead(progress).get(p.book) ?? new Set<number>();
  const notes = reflectedSessions(progress);
  const readIn = (from: number, to: number) =>
    [...read].filter((c) => c >= from && c <= to).length;
  const here = read.has(p.chapter);
  const ways = chapterWays(progress, p.book, p.chapter);
  const count = readIn(1, p.chapters);
  const all = count === p.chapters;
  const title = `${p.name} ${p.chapter}`;
  const standing = test ? bookTestStanding(progress, p.book, test) : null;
  const bookKey = bookReflectionKey(p.book);
  const showBook = standing ? standing.open || all : all;

  const arc = arcs.find((a) => a.from <= p.chapter && p.chapter <= a.to);
  const arcLen = arc ? arc.to - arc.from + 1 : 0;
  const arcCount = arc ? readIn(arc.from, arc.to) : 0;
  const arcKey = arc ? arcReflectionKey(p.book, arc.from) : "";
  const arcDone = arc && arcCount === arcLen;
  // An arc's card waits at its last chapter, and anywhere in the arc until its
  // reflection is written, so finishing out of order still finds it.
  const showArc =
    arc && arcDone && (p.chapter === arc.to || !wroteUnder(notes, arcKey));

  return (
    // over the reader's fixed landscape (reading-scene.tsx, z 5), which is
    // drawn above the text and would wash the cards' words out
    <section aria-label={`Reading ${p.name}`} className="relative z-[6] mt-14">
      {/* the end of the text, then one card for where the reader stands
          (Rob, 2026-12-08: "that whole bottom section ... looks just tacked
          on") */}
      <div aria-hidden className="flex items-center gap-4">
        <span className="h-px flex-1 bg-rule" />
        <svg viewBox="-27 -27 54 54" className="size-5">
          <Flower />
        </svg>
        <span className="h-px flex-1 bg-rule" />
      </div>
      {/* one card, the book's sketch a wordless band across its top: text
          never sits on a painting (RULES.md; design-review-rule-breaks) */}
      <div className={cn(CARD, "mt-8 overflow-hidden font-ui")}>
        {sketch && (
          <div
            aria-hidden
            data-ai-art-hide
            className="relative -mx-(--space-5) -mt-(--space-5) mb-(--space-4) h-34 mask-b-from-60% md:h-48 dark:opacity-50"
          >
            <Image
              src={sketch}
              alt=""
              fill
              sizes="(min-width: 48rem) 48rem, 100vw"
              className="object-cover object-[center_40%]"
            />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <p className="type-kicker text-ink">End of the chapter</p>
            <p className="mt-1 font-reading text-xl leading-tight">{title}</p>
          </div>
          <Button
            type="button"
            variant={here ? "secondary" : "primary"}
            aria-pressed={here}
            title={here ? "Tap to unmark" : undefined}
            onClick={() => markChapter(p.book, p.chapter, !here)}
          >
            {here && <Check aria-hidden className="size-4" strokeWidth={2.5} />}
            {here ? "Read" : `Mark ${title} read`}
          </Button>
        </div>
        {/* sent here by a Path: the way back, under the card's heading, at the
            end of that passage only (end-card-return-due) */}
        <ReturnButton className="mt-4" passageOnly />
        <BookStrip
          chapters={p.chapters}
          read={read}
          here={p.chapter}
          label={`${count} of ${p.chapters} chapters of ${p.name} read`}
        />
        <p className="mt-2 type-ui-caption text-ink-muted tabular-nums">
          {all
            ? p.chapters === 1
              ? `You've read ${p.name}.`
              : `All ${p.chapters} chapters of ${p.name} read.`
            : `${count} of ${plural(p.chapters, "chapter")} of ${p.name} read`}
          {!all && arc && !arcDone
            ? `, ${arcCount} of ${arcLen} in ${arc.title}.`
            : !all && "."}
        </p>
        {ways.size > 0 && (
          <ul
            aria-label={`Awards for ${title}`}
            className="mt-4 flex flex-wrap gap-2 border-t border-rule pt-4"
          >
            {ways.has("listened") && (
              <Award icon={<Headphones aria-hidden className="size-3.5" />}>
                Listened
              </Award>
            )}
            {ways.has("read") && (
              <Award icon={<BookOpenCheck aria-hidden className="size-3.5" />}>
                Read through
              </Award>
            )}
          </ul>
        )}
        {children}
      </div>
      {showArc && (
        <MarkCard
          overline={`${p.name} ${arc.from}–${arc.to} read`}
          title={arc.title}
          art={arc.art}
          book={`${p.name} ${arc.from}`}
          label={`${arc.from}–${arc.to}`}
          earned
          stamp={arc.award !== false}
          session={arcKey}
          reflect={arc.reflect}
          guided={arc.guided}
          done={`You've read ${p.name} ${arc.from}–${arc.to}.`}
          todo={null}
          hint="Reflect if you like. It's optional."
        />
      )}
      {showBook && p.mark && standing && (
        <MarkCard
          overline={
            standing.tier
              ? `${TIER_LABEL[standing.tier]} seal earned`
              : `Finishing ${p.name}`
          }
          title={p.mark.title}
          art={p.mark.art}
          book={p.name}
          label={p.name}
          tier={standing.tier}
          tested
          earned={!!standing.tier}
          session={bookKey}
          reflect={p.mark.reflect}
          guided={p.mark.guided}
          done={
            <>
              You&apos;ve finished {p.name}.{" "}
              <TestLink book={p.book} name={p.name} retake />
            </>
          }
          todo={
            <>
              Get four in five of the chapter questions right and score 80% or
              more on the {p.name} test to earn the seal: bronze at 80%, silver
              at 90%, gold at 100%. <TestLink book={p.book} name={p.name} />
            </>
          }
        />
      )}
      {all && p.mark && !standing && (
        <MarkCard
          overline="Stamp earned"
          title={p.mark.title}
          art={p.mark.art}
          book={p.name}
          label={p.name}
          earned
          session={bookKey}
          reflect={p.mark.reflect}
          guided={p.mark.guided}
          done={`You've finished ${p.name}.`}
          todo={null}
          hint={
            booksReflectedOn(progress).has(p.book)
              ? "Read and reflected: a small diamond sits inside your book's open one."
              : "Optional: answer this book's reflections in a few lines, and a small diamond sets inside your book's open one."
          }
        />
      )}
    </section>
  );
}

function MarkCard(c: {
  art?: Art;
  /** The stamp's seed: the same book always sits at the same angle. */
  book: string;
  /** For a tested book, the seal's tier once earned. */
  tier?: SealTier | null;
  tested?: boolean;
  overline: string;
  title: string;
  label: string;
  earned: boolean;
  session: string;
  reflect: string;
  guided?: GuidedSet;
  /** False: no stamp (an arc with questions but no bookmark). */
  stamp?: boolean;
  done: ReactNode;
  todo: ReactNode;
  /** Above the reflection: that it is optional, and what it adds. */
  hint?: string;
}) {
  return (
    <div className={cn(CARD, "mt-4 flex gap-4 sm:gap-5")}>
      {c.stamp !== false && (
        <BookAward
          book={c.book}
          label={c.label}
          earned={c.earned}
          tier={c.tier}
          tested={c.tested}
          size={88}
          className="shrink-0"
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="type-kicker text-ink">{c.overline}</p>
        <h2 className="mt-1 font-reading text-xl leading-tight">{c.title}</h2>
        <p className="mt-2 font-ui text-sm">
          {c.earned ? (
            <>
              {c.done}{" "}
              <Link href="/journey/books" className={LINK}>
                See your stamps and seals
              </Link>
              .
            </>
          ) : (
            c.todo
          )}
        </p>
        <div className="mt-5 border-t border-rule pt-5">
          {c.hint && (
            <p className="mb-3 font-ui text-sm text-ink-muted">{c.hint}</p>
          )}
          <GuidedReflection
            session={c.session}
            prompt={c.reflect}
            set={c.guided}
          />
        </div>
      </div>
    </div>
  );
}

function TestLink({
  book,
  name,
  retake,
}: {
  book: string;
  name: string;
  retake?: boolean;
}) {
  return (
    <Link href={`/read/${book}/test`} className={LINK}>
      {retake ? `Retake the ${name} test` : `Take the ${name} test`}
    </Link>
  );
}

/**
 * The book's chapters as a strip, read ones filled, this one marked: a
 * segment each for a short book, one bar for a long one.
 */
function BookStrip({
  chapters,
  read,
  here,
  label,
}: {
  chapters: number;
  read: Set<number>;
  here: number;
  label: string;
}) {
  if (chapters > 30) {
    return (
      <ProgressBar
        value={read.size}
        max={chapters}
        label={label}
        tone="gilt"
        className="mt-5"
      />
    );
  }
  return (
    <div role="img" aria-label={label} className="mt-5 flex gap-1">
      {Array.from({ length: chapters }, (_, i) => i + 1).map((c) => (
        <span
          key={c}
          className={cn(
            "h-1.5 flex-1 rounded-full",
            read.has(c) ? "bg-(--gilt)" : "bg-surface-sunken",
            c === here && "outline-2 outline-offset-2 outline-rule-strong",
          )}
        />
      ))}
    </div>
  );
}

/** A chapter award: plain chips until Rob's award design lands. */
function Award({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="inline-flex h-7 items-center gap-1.5 rounded-pill border border-rule bg-surface-raised px-2.5 font-ui text-xs text-ink">
      {icon}
      {children}
    </li>
  );
}
