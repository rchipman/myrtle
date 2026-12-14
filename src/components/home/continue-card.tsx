"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import Link from "@/components/myrtle/link";
import { ArtSwap } from "@/components/myrtle/art-swap";
import { ButtonLink } from "@/components/myrtle/button";
import { DeckButton } from "@/components/progress/deck-button";
import { BookCover } from "@/components/progress/journey-row";
import { bookWon } from "@/components/progress/won";
import { bibleHref } from "@/lib/bible/bible-href";
import type { HomeContinueBook } from "@/lib/content/home-continue";
import type { BookArtImage } from "@/lib/content/schema";
import type { EraId } from "@/lib/story";
import { cn } from "@/lib/cn";
import {
  useFetchedJson,
  useJourney,
  useJourneyData,
  useProgress,
} from "@/lib/progress/hooks";
import { latestRead, type LatestRead } from "@/lib/progress/latest-read";
import type { ProgressState } from "@/lib/progress/model";
import { chaptersRead } from "@/lib/progress/rules";
import { CARD } from "@/lib/ui";

/** The size the path card's passport is drawn at, so the two sit level. */
const OBJECT = 76;

/**
 * The home page's cards: the path, then, once the reader has started
 * something outside it, a continue card for the book or key idea they were
 * in last (Rob, 2026-12-14: "it should look basically the same but use the
 * deck or the book instead"), then the did-you-know card. Three across on a
 * wide screen when the continue card is there, two otherwise.
 */
export function HomeCards({
  path,
  extra,
}: {
  path: ReactNode;
  /** The did-you-know card, when there are facts or verses to show. */
  extra?: ReactNode;
}) {
  const progress = useProgress();
  const latest = progress ? latestRead(progress) : null;
  const book = useFetchedJson<HomeContinueBook>(
    latest ? `/api/home-continue/${latest.book}` : null,
  );
  const shown = !!(progress && latest && book && book.slug === latest.book);
  const count = 1 + (shown ? 1 : 0) + (extra ? 1 : 0);
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-(--space-5)",
        count > 1 && "lg:grid-cols-2",
        count > 2 && "xl:grid-cols-3",
      )}
    >
      {path}
      {shown && <ContinueCard state={progress} latest={latest} book={book} />}
      {extra && (
        <div
          className={cn(
            "grid min-w-0 grid-cols-1",
            // two across on a laptop: the third card sits centred under
            // the first two, one column wide (its picture stays the size
            // of theirs)
            count > 2 &&
              "lg:col-span-2 lg:w-[calc(50%-var(--space-5)/2)] lg:justify-self-center xl:col-span-1 xl:w-auto",
          )}
        >
          {extra}
        </div>
      )}
    </div>
  );
}

/**
 * Where the reader was last outside the path: a Bible chapter, shown with
 * the book's hardback cover, or a key idea, shown with the book's deck.
 * Built as the path card is: the picture band, the kicker, the title and a
 * line under it, the cover or deck, and a filled Continue.
 */
export function ContinueCard({
  state,
  latest,
  book,
}: {
  state: ProgressState;
  latest: LatestRead;
  book: HomeContinueBook;
}) {
  const j = useJourney(useJourneyData());
  const read = chaptersRead(state).get(book.slug)?.size ?? 0;

  if (latest.kind === "chapter") {
    const last = Math.min(latest.chapter, book.chapters);
    const next = latest.read && last < book.chapters ? last + 1 : last;
    const done = read >= book.chapters;
    return (
      <Frame
        id="continue-book"
        image={book.image}
        overline="Reading · Continue"
        title={`Continue: ${book.name} ${next}`}
        caption={[`Chapter ${next} of ${book.chapters}`, `${read} read`].join(
          " · ",
        )}
        object={
          <BookCover
            s={{
              osis: book.osis,
              name: book.name,
              era: book.era as EraId | undefined,
              genre: book.genre,
            }}
            read={read}
            of={book.chapters}
            width={OBJECT}
            won={
              j
                ? bookWon(
                    state,
                    j.earned,
                    book.slug,
                    j.facts.bookTests?.get(book.slug),
                  )
                : undefined
            }
          />
        }
        note={
          done
            ? `Every chapter of ${book.name} read.`
            : `Read all ${book.chapters} chapters to stamp the book.`
        }
        href={bibleHref(book.osis, next)}
        more={
          book.id
            ? { href: `/read/${book.id}`, label: `About ${book.name}` }
            : undefined
        }
      />
    );
  }

  // a key idea: the one opened last, or the next unread after it once read
  const ideas = book.ideas;
  const credited = new Set(
    state.reads.filter((r) => !r.session).map((r) => r.idea),
  );
  const at = latest.idea ? ideas.findIndex((i) => i.id === latest.idea) : -1;
  const next =
    at < 0
      ? (ideas.find((i) => !credited.has(i.id)) ?? ideas[0])
      : credited.has(ideas[at].id)
        ? (ideas.slice(at + 1).find((i) => !credited.has(i.id)) ?? ideas[at])
        : ideas[at];
  const n = next ? ideas.indexOf(next) + 1 : 0;
  const ideasRead = ideas.filter((i) => credited.has(i.id)).length;
  const base = `/read/${book.id ?? book.slug}`;
  return (
    <Frame
      id="continue-idea"
      image={next?.image ?? book.image}
      overline={`Key ideas · ${book.name}`}
      title={next ? `Continue: ${next.title}` : `Continue: ${book.name}`}
      caption={[next && `Idea ${n} of ${ideas.length}`, `${ideasRead} read`]
        .filter(Boolean)
        .join(" · ")}
      object={<DeckButton book={book.slug} width={68} />}
      note={`Read each key idea and answer its questions to collect its card.`}
      href={next ? `${base}/${next.id}` : base}
      more={{ href: base, label: `All ${ideas.length} ideas` }}
    />
  );
}

function Frame({
  id,
  image,
  overline,
  title,
  caption,
  object,
  note,
  href,
  more,
}: {
  id: string;
  image?: BookArtImage;
  overline: string;
  title: string;
  caption: string;
  object: ReactNode;
  note: string;
  href: string;
  more?: { href: string; label: string };
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn(CARD, "flex flex-col")}
    >
      {/* the same band as the path card's, so the cards sit level */}
      {image && (
        <figure className="-mx-2 -mt-2">
          <div className="scene-band relative aspect-[3/1] w-full overflow-hidden">
            <ArtSwap img={image}>
              {(pic, paired) => (
                <Image
                  src={pic.src}
                  alt={pic.alt}
                  fill
                  sizes="(min-width: 80rem) 24rem, (min-width: 64rem) 36rem, 100vw"
                  loading={paired ? "lazy" : undefined}
                  className="object-cover"
                  style={{
                    objectPosition: `${(pic.focus?.[0] ?? 0.5) * 100}% ${(pic.focus?.[1] ?? 0.5) * 100}%`,
                  }}
                />
              )}
            </ArtSwap>
          </div>
          <figcaption className="mx-2 mt-(--space-1) truncate type-ui-caption text-ink-muted">
            <ArtSwap img={image}>{(pic) => pic.title}</ArtSwap>
          </figcaption>
        </figure>
      )}
      <p className="mt-(--space-3) type-kicker text-ink">{overline}</p>
      <h2 id={`${id}-title`} className="mt-(--space-1) type-headline-s">
        {title}
      </h2>
      <p className="mt-(--space-1) type-ui-caption text-ink-muted">{caption}</p>
      <div className="mt-(--space-4) flex items-center gap-(--space-4)">
        {object}
        <p className="type-ui-caption text-ink-muted">{note}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-(--space-4) gap-y-(--space-2) pt-(--space-5)">
        <ButtonLink href={href}>
          Continue <span aria-hidden>→</span>
        </ButtonLink>
        {more && (
          <Link
            href={more.href}
            className="type-ui-caption text-ink-muted link-underline hover:text-ink"
          >
            {more.label}
          </Link>
        )}
      </div>
    </section>
  );
}
