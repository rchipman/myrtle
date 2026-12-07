"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Lightbulb, X } from "lucide-react";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import type { Certainty } from "@/lib/content/schema";
import { bookFromSlug } from "@/lib/bible/bible-href";
import { bookSlug } from "@/lib/bible/books";
import { cn } from "@/lib/cn";
import { dismissFact, useDismissedFacts } from "@/lib/dyk-dismissed";
import { dayNumber } from "@/lib/progress/dates";
import { useProgress, useToday } from "@/lib/progress/hooks";
import type { ProgressState } from "@/lib/progress/model";
import { CARD } from "@/lib/ui";

export type DidYouKnowView = {
  id: string;
  title: string;
  text: string;
  certainty: Certainty;
  /** Already formatted for display. */
  refs: string[];
  /** The Then & Now entry the card links to, if it has one. */
  reference?: { href: string; term: string };
  image: {
    src: string;
    alt: string;
    title: string;
    credit: string;
    sourceUrl: string;
    focus?: [number, number];
  };
  /** The page in Myrtle the fact comes from. */
  from: { href: string; label: string };
  /** The books it is about, as slugs ("ruth"). */
  books: string[];
};

/** A verse for readers who have not started anything yet. */
export type VerseView = {
  ref: string;
  text: string;
  /** The verse in the reader: /bible/john/3#bsb-v16. */
  href: string;
  /** "John 3", for the link. */
  chapter: string;
};

/**
 * The book the reader was in most recently, as a slug ("1-samuel"): from
 * ideas read, quiz answers, chapters marked read, and the last page opened.
 * Null if they have not started anything.
 */
function currentBook(p: ProgressState): string | null {
  let best: { book: string; at: number } | null = null;
  const consider = (book: string | undefined, at: number) => {
    if (book && (!best || at > best.at)) best = { book, at };
  };
  for (const r of p.reads) consider(r.book, r.at);
  for (const a of p.answers) consider(a.book, a.at);
  for (const c of p.chapters) if (c.read) consider(c.book, c.at);
  const v = p.lastViewed;
  if (v) {
    const [, section, slug] = v.href.split(/[/#?]/);
    if (section === "read") consider(slug, v.at);
    if (section === "bible") {
      const b = slug && bookFromSlug(slug);
      if (b) consider(bookSlug(b), v.at);
    }
  }
  return (best as { book: string } | null)?.book ?? null;
}

const started = (p: ProgressState) =>
  p.reads.length + p.answers.length + p.chapters.length > 0 || !!p.lastViewed;

/**
 * One card, never more than one per screen. A reader who has started
 * something gets a fact, picked from the book they were in last when there
 * is one, and a new one each day. A reader who has not started gets a verse
 * of the day. Hidden facts stay hidden in this browser.
 *
 * Until progress and the hidden list are known (server render, first paint)
 * the card keeps its space but stays invisible, so nothing flashes.
 */
export function DidYouKnowCard({
  facts,
  verses,
  className,
}: {
  facts: DidYouKnowView[];
  /** Verses for a reader who has not started. Left out (an idea page), it always shows a fact. */
  verses?: VerseView[];
  className?: string;
}) {
  const dismissed = useDismissedFacts();
  const progress = useProgress();
  const today = useToday();
  const pending = dismissed === null || progress === null || today === null;
  const n = today ? dayNumber(today) : 0;
  const pick = <T,>(list: T[]) => list[n % list.length];

  let fact: DidYouKnowView | undefined;
  if (!pending && (!verses || started(progress))) {
    const open = facts.filter((f) => !dismissed.has(f.id));
    const book = currentBook(progress);
    const near = book ? open.filter((f) => f.books.includes(book)) : [];
    fact = near.length ? pick(near) : open.length ? pick(open) : undefined;
  }
  const verse = fact || !verses?.length ? undefined : pick(verses);
  if (!pending && !fact && !verse) return null;

  const frame = cn(
    CARD,
    "relative flex flex-col",
    pending && "invisible",
    className,
  );
  const hide = pending
    ? { "aria-hidden": true as const, inert: true as const }
    : {};

  if (!fact)
    return (
      <aside
        aria-labelledby="dyk-verse"
        className={cn(frame, "justify-center")}
        {...hide}
      >
        <p className="flex items-center gap-(--space-1) type-ui-overline text-ink-muted">
          <BookOpen aria-hidden className="size-3.5" />
          Verse for today
        </p>
        {verse && (
          <>
            <blockquote
              id="dyk-verse"
              className="mt-(--space-3) font-reading text-xl leading-snug text-ink"
            >
              &ldquo;{verse.text}&rdquo;
            </blockquote>
            <p className="mt-(--space-2) type-ui-caption text-ink-muted">
              {verse.ref} (BSB)
            </p>
            <FromLink href={verse.href}>Read {verse.chapter}</FromLink>
          </>
        )}
      </aside>
    );

  const [fx, fy] = fact.image.focus ?? [0.5, 0.5];
  return (
    <aside aria-labelledby={`dyk-${fact.id}`} className={frame} {...hide}>
      {/* The same band as the path card beside it, so the two sit level. */}
      <figure className="-mx-2 -mt-2">
        <div className="relative aspect-[3/1] w-full overflow-hidden rounded-lg bg-surface-sunken">
          <Image
            src={fact.image.src}
            alt={fact.image.alt}
            fill
            sizes="(min-width: 64rem) 36rem, 100vw"
            style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
            className="object-cover"
          />
        </div>
        <figcaption className="mt-1 text-center font-ui text-xs text-ink-muted">
          <a
            href={fact.image.sourceUrl}
            rel="noopener noreferrer"
            target="_blank"
            className="underline decoration-rule underline-offset-2 hover:decoration-ink"
          >
            {fact.image.title}
          </a>{" "}
          · {fact.image.credit}
        </figcaption>
      </figure>
      <button
        type="button"
        onClick={() => dismissFact(fact.id)}
        aria-label="Hide this fact"
        className="absolute top-2 right-2 inline-flex size-11 items-center justify-center rounded-pill bg-page/80 text-ink-muted backdrop-blur-sm hover:bg-surface-sunken hover:text-ink"
      >
        <X aria-hidden className="size-4" />
      </button>
      <p className="mt-(--space-3) flex items-center gap-(--space-1) type-ui-overline text-ink-muted">
        <Lightbulb aria-hidden className="size-3.5" />
        Did you know?
      </p>
      <h2 id={`dyk-${fact.id}`} className="mt-(--space-1) type-headline-s">
        {fact.title}
      </h2>
      <p className="mt-(--space-3) type-body-reading">{fact.text}</p>
      <p className="mt-(--space-4) flex flex-wrap items-center gap-(--space-2) type-ui-caption text-ink-muted">
        <CertaintyBadge level={fact.certainty} />
        {fact.refs.join("; ")}
      </p>
      <div className="flex flex-wrap gap-x-(--space-4)">
        <FromLink href={fact.from.href}>{fact.from.label}</FromLink>
        {fact.reference && fact.reference.href !== fact.from.href && (
          <FromLink href={fact.reference.href}>
            Then &amp; Now: {fact.reference.term}
          </FromLink>
        )}
      </div>
    </aside>
  );
}

function FromLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="mt-(--space-3) inline-flex items-center gap-1 self-start type-ui-caption font-medium text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
    >
      {children}
      <ArrowRight aria-hidden className="size-3.5" />
    </Link>
  );
}
