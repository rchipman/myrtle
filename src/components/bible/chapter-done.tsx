"use client";
import Image from "next/image";
import Link from "next/link";
import { BookOpenCheck, Check, Headphones } from "lucide-react";
import { BookAward, type SealTier } from "@/components/myrtle/book-stamp";
import { Button } from "@/components/myrtle/button";
import { Flower } from "@/components/myrtle/brand";
import { Reflection } from "@/components/path/session-parts";
import { useProgress } from "@/lib/progress/hooks";
import {
  arcReflectionKey,
  bookReflectionKey,
  chapterWays,
  chaptersRead,
  reflectedSessions,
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

/** One arc of a long book: its chapters, its bookmark's title and question. */
type Art = { src: string; focus: number };

export type ArcMark = {
  art?: Art;
  from: number;
  to: number;
  title: string;
  reflect: string;
};

export type ChapterDoneProps = {
  /** The book's slug ("1-samuel"), as chapter marks and bookmarks name it. */
  book: string;
  name: string;
  chapter: number;
  chapters: number;
  /** The book's bookmark: its title and closing question. */
  mark?: { title: string; reflect: string; art?: Art };
  /** Bookmarks for the book's arcs, in order, where it is long enough to have them. */
  arcs?: ArcMark[];
  /**
   * The book's chapter quizzes, when every chapter has one: its bookmark is
   * then earned by the chapter questions and the book test (chapters.ts).
   */
  test?: ChapterQuizRef[];
  /** The book's sketch, faint behind the card; gone with AI art off. */
  sketch?: string;
  /** The chapter's questions, in the same card (Rob, 2026-12-10: "lets combine these cards"). */
  children?: ReactNode;
};

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

const LINK =
  "underline decoration-rule-strong underline-offset-4 hover:decoration-ink";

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
    arc && arcDone && (p.chapter === arc.to || !notes.has(arcKey));

  return (
    <section aria-label={`Reading ${p.name}`} className="mt-14">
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
      {/* one card, over the book's sketch like the book test on its overview
          page (Rob, 2026-12-10) */}
      <div
        className={cn(CARD, "relative isolate mt-8 overflow-hidden font-ui")}
      >
        {sketch && (
          <div
            aria-hidden
            className="absolute inset-0 -z-10 opacity-45 mask-l-from-20% mask-l-to-75% max-md:mask-t-from-10% max-md:mask-l-from-0% dark:opacity-15 [html[data-ai-art=off]_&]:hidden"
          >
            {/* the card is as wide as the reading column; on a phone the crop is a little wider than the screen */}
            <Image
              src={sketch}
              alt=""
              fill
              sizes="(min-width: 48rem) 48rem, max(100vw, 30rem)"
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
          overline={
            notes.has(arcKey)
              ? "Stamp earned"
              : `${p.name} ${arc.from}–${arc.to} read`
          }
          title={arc.title}
          art={arc.art}
          book={`${p.name} ${arc.from}`}
          label={`${arc.from}–${arc.to}`}
          earned={notes.has(arcKey)}
          session={arcKey}
          reflect={arc.reflect}
          done={`You've read ${p.name} ${arc.from}–${arc.to}.`}
          todo="Write a short reflection to earn this stamp."
        />
      )}
      {showBook && p.mark && standing && (
        <MarkCard
          overline={
            standing.tier && notes.has(bookKey)
              ? `${TIER_LABEL[standing.tier]} seal earned`
              : `Finishing ${p.name}`
          }
          title={p.mark.title}
          art={p.mark.art}
          book={p.name}
          label={p.name}
          tier={standing.tier}
          tested
          earned={!!standing.tier && notes.has(bookKey)}
          session={bookKey}
          reflect={p.mark.reflect}
          done={
            <>
              You&apos;ve finished {p.name}.{" "}
              <TestLink book={p.book} name={p.name} retake />
            </>
          }
          todo={
            standing.tier ? (
              <>
                {TIER_LABEL[standing.tier]} earned. A closing reflection
                finishes the seal.
              </>
            ) : (
              <>
                Get four in five of the chapter questions right and score 80% or
                more on the {p.name} test to earn the seal: bronze at 80%,
                silver at 90%, gold at 100%.{" "}
                <TestLink book={p.book} name={p.name} />
              </>
            )
          }
        />
      )}
      {all && p.mark && !standing && (
        <MarkCard
          overline={notes.has(bookKey) ? "Stamp earned" : `Finishing ${p.name}`}
          title={p.mark.title}
          art={p.mark.art}
          book={p.name}
          label={p.name}
          earned={notes.has(bookKey)}
          session={bookKey}
          reflect={p.mark.reflect}
          done={`You've finished ${p.name}.`}
          todo={`${
            p.chapters === 1
              ? "Its chapter is read."
              : `All ${p.chapters} chapters are read.`
          } A closing reflection earns the stamp.`}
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
  done: ReactNode;
  todo: ReactNode;
}) {
  return (
    <div className={cn(CARD, "mt-4 flex gap-4 sm:gap-5")}>
      <BookAward
        book={c.book}
        label={c.label}
        earned={c.earned}
        tier={c.tier}
        tested={c.tested}
        size={88}
        className="shrink-0"
      />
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
          <Reflection session={c.session} prompt={c.reflect} />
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
    const share = read.size / chapters;
    return (
      <div
        role="img"
        aria-label={label}
        className="mt-5 h-1.5 overflow-hidden rounded-full bg-surface-sunken"
      >
        <div
          className="h-full rounded-full bg-(--gilt)"
          style={{ width: `${share * 100}%` }}
        />
      </div>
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
