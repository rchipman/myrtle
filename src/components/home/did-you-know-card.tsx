"use client";

import Image from "@/components/myrtle/media-image";
import { PictureLightbox } from "@/components/myrtle/picture-lightbox";
import Link from "@/components/myrtle/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
} from "lucide-react";
import { ArtSwap, type SwapFields } from "@/components/myrtle/art-swap";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import type { Certainty } from "@/lib/content/schema";
import { bookFromSlug } from "@/lib/bible/bible-href";
import { bookSlug } from "@/lib/bible/books";
import { cn } from "@/lib/cn";
import { useProgress } from "@/lib/progress/hooks";
import type { ProgressState } from "@/lib/progress/model";
import { CARD } from "@/lib/ui";
import { creditLine } from "@/lib/credit";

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
    /** An artwork with nudity, and the picture shown when the reader hides it. */
    nudity?: true;
    swap?: SwapFields;
  };
  /** The page in Myrtle the fact comes from. */
  from: { href: string; label: string };
  /** The books it is about, as slugs ("ruth"). */
  books: string[];
};

/** What /api/home-cards serves: the home page's facts and verses. */
export type HomeCards = { facts: DidYouKnowView[]; verses: VerseView[] };

// Fetched once per tab, the first time a home card mounts.
let homeLoad: Promise<HomeCards> | undefined;
function useHomeCards(on: boolean) {
  const [data, setData] = useState<HomeCards | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    homeLoad ??= fetch("/api/home-cards").then((r) => {
      if (!r.ok) throw new Error(`home cards: ${r.status}`);
      return r.json() as Promise<HomeCards>;
    });
    homeLoad.then(
      (d) => live && setData(d),
      () => {
        homeLoad = undefined;
      },
    );
    return () => {
      live = false;
    };
  }, [on]);
  return data;
}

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
 * One card, never more than one per screen: a carousel of facts, those
 * about the book the reader was in last first, with a well-known verse
 * after every two (content/verses.json). It starts somewhere new each visit;
 * a reader who has not started anything opens on a verse.
 *
 * Until progress is known (server render, first paint)
 * the card keeps its space but stays invisible, so nothing flashes.
 */
export function DidYouKnowCard({
  facts: given,
  verses: givenVerses,
  className,
}: {
  /** The facts to show. Left out (the home page), every fact and the
   * well-known verses are fetched from /api/home-cards after it loads. */
  facts?: DidYouKnowView[];
  /** Well-known verses to mix in. Left out (an idea page), only facts. */
  verses?: VerseView[];
  className?: string;
}) {
  const loaded = useHomeCards(!given);
  const facts = given ?? loaded?.facts ?? [];
  const verses = given ? givenVerses : loaded?.verses;
  const progress = useProgress();
  const [step, setStep] = useState(0);
  // Where the facts start: a new place each visit, so the card is not the
  // same every time (Rob, 2026-12-10). Only used once progress is known,
  // after hydration, so server and client never disagree.
  const seed = useSyncExternalStore(noop, clientSeed, () => 0);
  // Until progress (and, on the home page, the facts) are known.
  const pending = progress === null || (!given && !loaded);
  // A turn of a list: the same order, started at a different place each visit.
  const rotate = <T,>(list: T[]) =>
    list.map((_, i) => list[(i + seed) % list.length]);

  // Facts about the book the reader is in come first, then the rest, with
  // a well-known verse after every two facts (Rob, 2026-12-10). A reader
  // who has not started anything opens on a verse.
  let order: Item[] = [];
  if (!pending) {
    const book = started(progress) ? currentBook(progress) : null;
    const near = book ? facts.filter((f) => f.books.includes(book)) : [];
    const factItems: Item[] = [
      ...rotate(near),
      ...rotate(facts.filter((f) => !near.includes(f))),
    ].map((f) => ({ kind: "fact", fact: f }));
    const verseItems: Item[] = rotate(verses ?? []).map((v) => ({
      kind: "verse",
      verse: v,
    }));
    const fresh = !!verses && !started(progress);
    order = interleave(factItems, verseItems, fresh);
  }
  const at = order.length
    ? ((step % order.length) + order.length) % order.length
    : 0;
  const item: Item | undefined = order[at];
  if (!pending && !item) return null;

  const frame = cn(
    CARD,
    "relative flex flex-col",
    pending && "invisible",
    className,
  );
  const hide = pending
    ? { "aria-hidden": true as const, inert: true as const }
    : {};

  const head = (overline: React.ReactNode) => (
    <div className="flex items-center justify-between gap-(--space-2)">
      <p className="flex items-center gap-(--space-1) type-kicker text-ink">
        {overline}
      </p>
      {order.length > 1 && (
        <div className="-mr-2 flex items-center type-ui-caption text-ink-muted">
          <button
            type="button"
            onClick={() => setStep(at - 1)}
            aria-label="Previous"
            className="inline-flex size-11 items-center justify-center rounded-pill hover:bg-surface-sunken hover:text-ink"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          <span aria-live="polite" className="tabular-nums">
            {at + 1} of {order.length}
          </span>
          <button
            type="button"
            onClick={() => setStep(at + 1)}
            aria-label="Next"
            className="inline-flex size-11 items-center justify-center rounded-pill hover:bg-surface-sunken hover:text-ink"
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </div>
  );

  if (!item || item.kind === "verse") {
    const verse = item?.verse;
    return (
      <aside aria-labelledby="dyk-verse" className={frame} {...hide}>
        {head(
          <>
            <BookOpen aria-hidden className="size-3.5" />
            Verse
          </>,
        )}
        {verse && (
          <div className="flex flex-1 flex-col justify-center py-(--space-4)">
            <blockquote
              id="dyk-verse"
              className="font-reading text-2xl leading-snug text-ink"
            >
              &ldquo;{verse.text}&rdquo;
            </blockquote>
            <p className="mt-(--space-2) type-ui-caption text-ink-muted">
              {verse.ref} (BSB)
            </p>
            <FromLink href={verse.href}>Read {verse.chapter}</FromLink>
          </div>
        )}
      </aside>
    );
  }
  const fact = item.fact;

  return (
    <aside aria-labelledby={`dyk-${fact.id}`} className={frame} {...hide}>
      {/* The same band as the path card beside it, so the two sit level. */}
      <figure className="-mx-2 -mt-2">
        <div className="relative aspect-[3/1] w-full overflow-hidden rounded-lg bg-surface-sunken">
          <ArtSwap img={fact.image}>
            {(pic, paired) => {
              const [fx, fy] = pic.focus ?? [0.5, 0.5];
              return (
                <Image
                  src={pic.src}
                  alt={pic.alt}
                  fill
                  sizes="(min-width: 64rem) 36rem, 100vw"
                  loading={paired ? "lazy" : undefined}
                  style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
                  className="object-cover"
                />
              );
            }}
          </ArtSwap>
          <PictureLightbox img={fact.image} />
        </div>
        {/* One line, like the path card's: the title gives way to the credit
            (which the licence requires). A credit too long for the line wraps
            under the title rather than pushing the card past a phone screen. */}
        <figcaption className="mt-1 flex flex-wrap justify-center gap-x-1 font-ui text-xs text-ink-muted">
          <ArtSwap img={fact.image}>
            {(pic) => (
              <>
                <a
                  href={pic.sourceUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                  data-tip={pic.title}
                  className="min-w-0 truncate underline decoration-rule underline-offset-2 hover:decoration-ink"
                >
                  {pic.title}
                </a>
                <span className="min-w-0 break-words">
                  · {creditLine(pic.credit)}
                </span>
              </>
            )}
          </ArtSwap>
        </figcaption>
      </figure>
      <div className="mt-(--space-2)">
        {head(
          <>
            <Lightbulb aria-hidden className="size-3.5" />
            Did you know?
          </>,
        )}
      </div>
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

/** One random start per page load, picked in the browser only: the server
 * render may not call Math.random (it fails the build). */
let picked: number | undefined;
const clientSeed = () => (picked ??= Math.floor(Math.random() * 1_000_000));
const noop = () => () => {};

type Item =
  { kind: "fact"; fact: DidYouKnowView } | { kind: "verse"; verse: VerseView };

/** Two facts, then a verse, while both last; a fresh reader starts on a verse. */
function interleave(facts: Item[], verses: Item[], verseFirst: boolean) {
  const out: Item[] = [];
  let f = 0;
  let v = 0;
  if (verseFirst && verses.length) out.push(verses[v++]);
  while (f < facts.length || v < verses.length) {
    for (let k = 0; k < 2 && f < facts.length; k++) out.push(facts[f++]);
    if (v < verses.length) out.push(verses[v++]);
  }
  return out;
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
      className="mt-(--space-3) inline-flex items-center gap-1 self-start type-ui-caption font-medium text-ink link-underline"
    >
      {children}
      <ArrowRight aria-hidden className="size-3.5" />
    </Link>
  );
}
