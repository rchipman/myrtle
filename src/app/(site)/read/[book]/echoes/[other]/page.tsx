import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, ArrowLeftRight, ChevronDown } from "lucide-react";
import { BookCover } from "@/components/myrtle/book-cover";
import { bookSketchSrc } from "@/components/myrtle/era-sketch";
import { RoundPic } from "@/components/myrtle/round-pic";
import { chapterIdeas, type ChapterIdea } from "@/lib/content/chapter-ideas";
import { coverOf } from "@/lib/content/shelf";
import { canonGenre } from "@/lib/content/read";
import type { EraId } from "@/lib/story";
import { BookCover as LeatherBook } from "@/components/progress/journey-row";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import {
  echoCounts,
  pairEchoes,
  type EchoPassage,
  type EchoVerse,
} from "@/lib/bible/xrefs";
import {
  getContent,
  visibleBook,
  visibleBooks,
} from "@/lib/content/site-content";
import { echoNotes } from "@/lib/content/echo-notes";
import { prerenderFew } from "@/lib/prerender";
import { KICKER, PANEL_RAISED } from "@/lib/ui";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const first = visibleBooks()[0];
  return first
    ? prerenderFew([{ book: first.id, other: "exodus" }])
    : [{ book: "__none__", other: "__none__" }];
}

function find(bookId: string, otherSlug: string) {
  const book = visibleBook(bookId);
  const other = BOOKS.find((b) => bookSlug(b) === otherSlug);
  if (!book || !other || other.osis === book.osis) return undefined;
  const rows = pairEchoes(book.osis, other.osis);
  const otherId = visibleBooks().find((b) => b.osis === other.osis)?.id;
  return rows.length > 0 ? { book, other, otherId, rows } : undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ book: string; other: string }>;
}): Promise<Metadata> {
  const p = await params;
  const found = find(p.book, p.other);
  return found
    ? {
        title: `${found.book.title} and ${found.other.name}`,
        description: `The verses of ${found.book.title} that readers linked to ${found.other.name}, side by side.`,
      }
    : {};
}

/** Lets notFound() return a real 404, as on the book pages. */
export const instant = false;

const REF =
  "font-sans text-xs font-semibold text-ink-muted underline decoration-rule underline-offset-4 hover:text-ink hover:decoration-ink";

/** A passage's verses in full, numbered when it runs past one verse. */
function Verses({ verses }: { verses: EchoVerse[] }) {
  const many = verses.length > 1;
  return (
    <p className="mt-1 font-read text-read-0 leading-read text-pretty text-ink">
      {verses.map((v) => (
        <span key={`${v.chapter}.${v.verse}`}>
          {many && (
            <sup className="mr-0.5 font-sans text-[0.65em] text-ink-muted tabular-nums">
              {v.verse}
            </sup>
          )}
          {v.text || (
            <span className="text-ink-muted italic">
              (left out of the text this reader follows)
            </span>
          )}{" "}
        </span>
      ))}
    </p>
  );
}

/** The story a verse belongs to: its medallion and title, linked. */
function StoryTag({ idea, size }: { idea?: ChapterIdea; size: number }) {
  if (!idea) return null;
  return (
    <Link
      href={idea.href}
      className="group inline-flex max-w-full items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <RoundPic src={idea.pic?.src} focus={idea.pic?.focus} size={size} />
      <span className="min-w-0 truncate font-read text-read--1 text-ink-muted italic group-hover:text-ink group-hover:underline group-hover:decoration-rule group-hover:underline-offset-4">
        {idea.title}
      </span>
    </Link>
  );
}

function Passage({ p, idea }: { p: EchoPassage; idea?: ChapterIdea }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link href={p.href} className={REF}>
          {p.label}
        </Link>
        <StoryTag idea={idea} size={24} />
      </div>
      <Verses verses={p.verses} />
    </div>
  );
}

/** One book of the pair: its picture, name and how much of it the page shows. */
/**
 * How a verse and its links connect, across both columns at the top of the
 * row so it reads as the bridge between them (Rob, 2026-12-13). With more
 * than one link, each line names the passage it is about.
 */
function ConnectNotes({
  notes,
  many,
}: {
  notes: Array<{ label: string; text: string }>;
  many: boolean;
}) {
  if (notes.length === 0) return null;
  return (
    <div className="rounded-sm border-l-2 border-gilt bg-surface-sunken/60 px-(--space-3) py-(--space-2) md:col-span-2">
      <p className="type-ui-label-s text-ink-muted">How they connect</p>
      <ul className="mt-1 space-y-1">
        {notes.map((n) => (
          <li
            key={n.label}
            className="font-sans text-sm leading-snug text-pretty text-ink"
          >
            {many && <span className="font-semibold">{n.label}. </span>}
            {n.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A book a side can swap to, with how many links the pair would show. */
type Pick = {
  osis: string;
  name: string;
  testament: string;
  href: string;
  count: number;
};

/**
 * Swap the book on one side, as on a device comparison page (Rob,
 * 2026-12-13): every book that links with the other side, by testament, each
 * with its count. Books with no links are left out.
 */
function SwapBook({
  current,
  picks,
  align,
}: {
  current: string;
  picks: Pick[];
  align: "left" | "right";
}) {
  const shown = picks.filter((p) => p.count > 0);
  const most = Math.max(1, ...shown.map((p) => p.count));
  const group = (t: string, title: string) => {
    const list = shown.filter((p) => p.testament === t);
    return list.length === 0 ? null : (
      <div>
        <p className="px-2 pb-1 type-ui-label-s text-ink-muted">{title}</p>
        <ul className="grid grid-cols-1 gap-px sm:grid-cols-2">
          {list.map((p) => (
            <li key={p.osis}>
              <Link
                href={p.href}
                aria-current={p.osis === current ? "page" : undefined}
                className="relative flex items-baseline justify-between gap-2 overflow-hidden rounded-sm px-2 py-1 font-sans text-sm text-ink hover:bg-surface-sunken aria-[current=page]:bg-surface-sunken aria-[current=page]:font-semibold focus-visible:outline-2 focus-visible:outline-focus"
              >
                {/* a faint bar: how many links, against the most */}
                <span
                  aria-hidden
                  className="absolute inset-y-1 left-0 rounded-r-sm bg-gilt/15"
                  style={{ width: `${(p.count / most) * 100}%` }}
                />
                <span className="relative truncate">{p.name}</span>
                <span className="relative shrink-0 text-xs text-ink-muted tabular-nums">
                  {p.count}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  };
  return (
    <details className="group/swap relative">
      <summary className="inline-flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-full border border-white/30 bg-surface-raised/90 px-2.5 font-sans text-xs font-medium text-ink shadow-raised backdrop-blur-sm hover:bg-surface-raised sm:px-3 select-none hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
        <span className="max-sm:sr-only">Swap book</span>
        <ChevronDown
          aria-hidden
          className="size-3.5 transition-transform group-open/swap:rotate-180"
        />
      </summary>
      <div
        className={`absolute top-full z-30 mt-2 max-h-[22rem] w-[min(28rem,85vw)] space-y-(--space-3) overflow-y-auto rounded-md border border-rule bg-surface-raised p-(--space-2) shadow-raised ${align === "right" ? "right-0" : "left-0"}`}
      >
        {group("OT", "Old Testament")}
        {group("NT", "New Testament")}
      </div>
    </details>
  );
}

function BookSide({
  id,
  osis,
  name,
  count,
  tilt = 0,
  badge,
  swap,
}: {
  swap?: React.ReactNode;
  id?: string;
  osis: string;
  /** the leather book sits a little askew (Rob, 2026-12-13) */
  tilt?: number;
  badge?: React.ReactNode;
  name: string;
  count: string;
}) {
  const cover = id ? coverOf(id) : undefined;
  const era = getContent().books.find((b) => b.osis === osis)?.storyPlace as
    EraId | undefined;
  /*
   * The name, its count and the swap sit in the foot of the picture over a
   * soft dark glow, beside the leather book (Rob, 2026-12-13). The name's
   * link stretches over the whole picture; the swap sits above it.
   */
  return (
    <div className="group relative min-w-0 pb-(--space-6)">
      <div className="relative">
        <BookCover
          cover={cover}
          sizes="(min-width: 768px) 24rem, 45vw"
          className="aspect-[3/2] w-full rounded-md transition-shadow group-hover:shadow-[0_0_0_1px_var(--rule-strong)]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 rounded-b-md bg-linear-to-t from-black/80 via-black/40 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-(--space-2) p-(--space-2) pl-[4.75rem] sm:p-(--space-3) sm:pl-[8.25rem]">
          {id ? (
            <Link
              href={`/read/${id}`}
              className="min-w-0 text-white [text-shadow:0_1px_10px_rgba(0,0,0,.85)] after:absolute after:inset-0 after:rounded-md focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
            >
              <span className="block truncate font-read text-read-1 leading-tight font-medium group-hover:underline group-hover:decoration-white/50 group-hover:underline-offset-4 sm:text-read-2">
                {name}
              </span>
              <span className="block type-ui-caption text-white/80 tabular-nums">
                {count}
              </span>
            </Link>
          ) : (
            <div className="min-w-0 text-white [text-shadow:0_1px_10px_rgba(0,0,0,.85)]">
              <span className="block truncate font-read text-read-1 leading-tight font-medium sm:text-read-2">
                {name}
              </span>
              <span className="block type-ui-caption text-white/80 tabular-nums">
                {count}
              </span>
            </div>
          )}
          <div className="relative z-10 shrink-0">{swap}</div>
        </div>
      </div>
      {/* the book's leather cover from My Journey, standing askew on its picture */}
      <span
        className="pointer-events-none absolute bottom-0 left-(--space-2) origin-bottom-left scale-[.6] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-0! sm:left-(--space-4) sm:scale-100 motion-reduce:transition-none"
        style={{ rotate: `${tilt}deg` }}
      >
        <LeatherBook
          s={{ osis, name, era, genre: canonGenre(osis) }}
          read={1}
          of={2}
          width={96}
          ribbon={false}
          bare
        />
      </span>
      {/* the link count rides the gutter, level with the middle of the pictures */}
      {badge && (
        <span className="pointer-events-none absolute inset-x-0 top-0 aspect-[3/2]">
          {badge}
        </span>
      )}
    </div>
  );
}

/**
 * Two books' shared verses side by side (Rob, 2026-12-13): from a book's
 * "Echoes in other books" bars, each book opens this page, where every verse
 * of the first that readers linked to the second sits on the left and the
 * verses it links to on the right, in the first book's order, a heading per
 * chapter. Only the first book's list is read, so the count matches its bar.
 */
export default async function EchoesPage({
  params,
}: {
  params: Promise<{ book: string; other: string }>;
}) {
  const p = await params;
  const found = find(p.book, p.other);
  if (!found) notFound();
  const { book, other, otherId, rows } = found;
  const mine = chapterIdeas(book.osis);
  const theirs = chapterIdeas(other.osis);
  const notes = otherId ? echoNotes(book.id, otherId) : {};
  const links = rows.reduce((a, r) => a + r.links.length, 0);
  const info = (osis: string) => BOOKS.find((b) => b.osis === osis);
  const mineOut = echoCounts(book.osis);
  const leftPicks: Pick[] = visibleBooks()
    .filter((b) => b.osis !== other.osis)
    .map((b) => ({
      osis: b.osis,
      name: b.title,
      testament: info(b.osis)?.testament ?? "OT",
      href: `/read/${b.id}/echoes/${bookSlug(other)}`,
      count: echoCounts(b.osis)[other.osis] ?? 0,
    }));
  const rightPicks: Pick[] = BOOKS.filter((b) => b.osis !== book.osis).map(
    (b) => ({
      osis: b.osis,
      name: b.name,
      testament: b.testament,
      href: `/read/${book.id}/echoes/${bookSlug(b)}`,
      count: mineOut[b.osis] ?? 0,
    }),
  );
  const self = info(book.osis);
  /* the other way round reads the other book's own links, so its count may differ */
  const flip =
    otherId && self && (echoCounts(other.osis)[book.osis] ?? 0) > 0
      ? `/read/${otherId}/echoes/${bookSlug(self)}`
      : undefined;
  const chapters = [...new Set(rows.map((r) => r.from.chapter))];

  return (
    <div className="relative pb-16">
      {/* the first book's sketch, faint, as at the top of its page */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 -z-10 -mt-(--space-6) h-[30rem] w-screen -translate-x-1/2 opacity-30 mask-b-from-30% mask-b-to-100% lg:-mt-(--space-7) dark:opacity-15 [html[data-ai-art=off]_&]:hidden"
      >
        <Image
          src={bookSketchSrc(book.id)}
          alt=""
          fill
          sizes="max(100vw, 64rem)"
          className="object-cover object-[center_35%]"
        />
      </div>
      <Link
        href={`/read/${book.id}#numbers`}
        className="group inline-flex items-center gap-1.5 font-sans text-sm text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <ArrowLeft
          aria-hidden
          className="size-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
        />
        {book.title} by the numbers
      </Link>
      <p className={`mt-(--space-5) ${KICKER}`}>
        Echoes <DraftBadge className="ml-1" />
      </p>
      <h1 className="mt-(--space-1) font-read text-4xl leading-tight font-medium text-ink md:text-5xl">
        {book.title} and {other.name}
      </h1>
      {/* the two pictures sit over the two columns of verses below (Rob, 2026-12-13) */}
      <div className="mt-(--space-5) grid grid-cols-2 gap-x-(--space-4) md:gap-x-(--space-6) md:px-(--space-5)">
        <BookSide
          id={book.id}
          osis={book.osis}
          name={book.title}
          count={`${rows.length} ${rows.length === 1 ? "verse" : "verses"}`}
          tilt={-4}
          swap={<SwapBook current={book.osis} picks={leftPicks} align="left" />}
          badge={
            <>
              <span className="absolute top-1/2 right-0 z-10 grid size-16 translate-x-[calc(50%+var(--space-2))] -translate-y-1/2 place-items-center rounded-full border-2 border-gilt bg-surface-raised text-center shadow-raised ring-4 ring-surface-raised/60 sm:size-20 md:translate-x-[calc(50%+var(--space-3))]">
                <span className="leading-none">
                  <span className="block font-read text-read-1 font-medium text-ink tabular-nums sm:text-read-2">
                    {links}
                  </span>
                  <span className="mt-0.5 block font-sans text-[10px] tracking-[0.12em] text-ink-muted uppercase">
                    {links === 1 ? "link" : "links"}
                  </span>
                </span>
              </span>
              {flip && (
                <Link
                  href={flip}
                  aria-label={`Swap sides: ${other.name} and ${book.title}`}
                  title="Swap sides"
                  className="pointer-events-auto absolute bottom-(--space-3) right-0 z-10 grid size-9 translate-x-[calc(50%+var(--space-2))] place-items-center rounded-full border border-rule bg-surface-raised text-ink-muted hover:border-gilt hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:translate-x-[calc(50%+var(--space-3))]"
                >
                  <ArrowLeftRight aria-hidden className="size-4" />
                </Link>
              )}
            </>
          }
        />
        <BookSide
          id={otherId}
          osis={other.osis}
          name={other.name}
          count={`${new Set(rows.flatMap((r) => r.links.map((l) => l.label))).size} passages`}
          tilt={-4}
          swap={
            <SwapBook current={other.osis} picks={rightPicks} align="right" />
          }
        />
      </div>
      {/* what the page holds, where it comes from, and where to jump: one band before the echoes (Rob, 2026-12-13) */}
      <div className="mt-(--space-6) border-y border-rule py-(--space-4) md:px-(--space-5)">
        <div className="flex flex-wrap items-baseline justify-between gap-x-(--space-6) gap-y-(--space-2)">
          <p className="font-read text-read-1 leading-read-tight text-pretty text-ink">
            {rows.length} {rows.length === 1 ? "verse" : "verses"} of{" "}
            {book.title}, {links} {links === 1 ? "link" : "links"} into{" "}
            {other.name}.
          </p>
          {chapters.length > 1 && (
            <nav
              aria-label={`${book.title} chapters`}
              className="flex flex-wrap items-center gap-x-(--space-2) gap-y-1"
            >
              <span className="mr-1 type-ui-caption text-ink-muted">
                Jump to chapter
              </span>
              {chapters.map((c) => (
                <a
                  key={c}
                  href={`#ch-${c}`}
                  className="grid h-7 min-w-7 place-items-center rounded-full border border-rule bg-surface-raised px-1.5 font-sans text-xs text-ink tabular-nums hover:border-gilt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {c}
                </a>
              ))}
            </nav>
          )}
        </div>
        <p className="mt-(--space-2) max-w-prose type-ui-caption text-ink-muted">
          Cross-references from OpenBible.info, kept where readers voted them
          useful. They link by theme and wording, so most are echoes rather than
          quotations; the most voted link comes first.
        </p>
      </div>

      {chapters.map((c) => (
        <section key={c} id={`ch-${c}`} className="mt-(--space-6) scroll-mt-24">
          <div className="flex flex-wrap items-center gap-x-(--space-4) gap-y-2 border-b border-rule pb-(--space-2)">
            <h2 className="font-read text-read-1 leading-tight font-medium text-ink">
              {book.title} {c}
            </h2>
            <StoryTag idea={mine.get(c)} size={36} />
          </div>
          <ol className="mt-(--space-3) space-y-(--space-3)">
            {rows
              .filter((r) => r.from.chapter === c)
              .map((r) => (
                <li
                  key={r.from.verse}
                  className={`${PANEL_RAISED} grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-4) p-(--space-5) md:grid-cols-2`}
                >
                  <ConnectNotes
                    notes={r.links.flatMap((l) => {
                      const n = notes[`${r.from.label} > ${l.label}`];
                      return n ? [{ label: l.label, text: n }] : [];
                    })}
                    many={r.links.length > 1}
                  />
                  <div>
                    <Link href={r.from.href} className={REF}>
                      {r.from.label}
                    </Link>
                    <Verses verses={[r.from]} />
                  </div>
                  <div className="space-y-(--space-4) max-md:border-t max-md:border-rule max-md:pt-(--space-4) md:border-l md:border-rule md:pl-(--space-6)">
                    {r.links.map((l) => (
                      <Passage
                        key={l.label}
                        p={l}
                        idea={theirs.get(l.verses[0]?.chapter ?? 0)}
                      />
                    ))}
                  </div>
                </li>
              ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
