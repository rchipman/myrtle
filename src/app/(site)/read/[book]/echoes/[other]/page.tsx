import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, ArrowLeftRight, ArrowUp } from "lucide-react";
import { BookCover } from "@/components/myrtle/book-cover";
import { bookSketchSrc } from "@/components/myrtle/era-sketch";
import { RoundPic } from "@/components/myrtle/round-pic";
import { chapterIdeas, type ChapterIdea } from "@/lib/content/chapter-ideas";
import { coverOf } from "@/lib/content/shelf";
import { canonGenre } from "@/lib/content/read";
import type { EraId } from "@/lib/story";
import { BookCover as LeatherBook } from "@/components/progress/journey-row";
import { COVER_TONE, spineArt } from "@/lib/spine-sketch";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { QuoteBlock, QuoteDivider } from "@/components/myrtle/quote-block";
import { speechLegend } from "@/components/myrtle/speech-text";
import { SiteTranslationSwitch } from "@/components/myrtle/translation-switch";
import { passageQuote } from "@/lib/content/quote-listen";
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
import {
  echoNotes,
  echoTags,
  echoStrengths,
  isLoose,
  STRENGTH_LABEL,
  type EchoStrength,
  type EchoTags,
} from "@/lib/content/echo-notes";
import { EchoReach } from "@/components/bible/echo-reach";
import { SwapBook, type SwapPick } from "@/components/bible/swap-book";
import { ChapterJumps } from "@/components/bible/chapter-jumps";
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

/*
 * Links that only share a topic or a word wait behind the band's "All links"
 * (Rob, 2026-12-13): hidden until <html> carries data-echo-loose.
 */
const LOOSE = "hidden [html[data-echo-loose]_&]:block";
const LOOSE_GRID = "hidden [html[data-echo-loose]_&]:grid";

/** A count as the default view has it, and as "All links" has it. */
function Two({ shown, all }: { shown: React.ReactNode; all: React.ReactNode }) {
  if (shown === all) return <>{shown}</>;
  return (
    <>
      <span className="[html[data-echo-loose]_&]:hidden">{shown}</span>
      <span className="hidden [html[data-echo-loose]_&]:inline">{all}</span>
    </>
  );
}

/** What kind of link this is, beside its reference. */
function StrengthBadge({ strength }: { strength?: EchoStrength }) {
  if (!strength) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-1.5 py-px font-sans text-[10px] font-semibold tracking-[0.08em] uppercase ${
        isLoose(strength)
          ? "border-dashed border-rule text-ink-muted"
          : "border-gilt/70 text-ink"
      }`}
    >
      {STRENGTH_LABEL[strength]}
    </span>
  );
}

/** What a link's tags say on hover (Rob, 2026-12-13): named, not argued. */
const TAG_TIP = {
  prophecy: "Read as a prophecy of Jesus",
  blessing: "God keeps a promise",
  judgment: "God carries out a warning",
  kept: "A law of Moses kept",
  broken: "A law of Moses broken",
  foreshadow: "Read as a picture of Jesus",
  same: "The same event, told twice",
  reversal: "The later passage turns the earlier around",
} as const;

/** A tag beside the strength: Prophecy, Promise or Law. */
function TagBadge({
  label,
  tip,
}: {
  label: string;
  tip: (typeof TAG_TIP)[keyof typeof TAG_TIP];
}) {
  return (
    <span
      data-tip={tip}
      className="inline-flex items-center rounded-full border border-gilt bg-gilt/15 px-1.5 py-px font-sans text-[10px] font-semibold tracking-[0.08em] text-ink uppercase"
    >
      {label}
    </span>
  );
}

const REF =
  "font-sans text-xs font-semibold text-ink-muted underline decoration-rule underline-offset-4 hover:text-ink hover:decoration-ink";

/**
 * A passage's verses in full, as every other quote shows them: speech, the
 * BSB/KJV switch and the narrator (Rob, 2026-12-13); the plain numbered
 * verses only when the BSB leaves the passage out.
 */
function Verses({ label, verses }: { label: string; verses: EchoVerse[] }) {
  const quote = passageQuote(label);
  if (quote) return <QuoteBlock quote={quote} bare className="mt-1" />;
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
      <RoundPic src={idea.pic?.src} focus={idea.pic?.focus} size={size} thin />
      <span className="min-w-0 truncate font-read text-read--1 text-ink-muted italic group-hover:text-ink group-hover:underline group-hover:decoration-rule group-hover:underline-offset-4">
        {idea.title}
      </span>
    </Link>
  );
}

type LinkTags = {
  prophecy: boolean;
  promise?: EchoTags["promise"][string];
  law?: EchoTags["law"][string];
  foreshadow: boolean;
  same: boolean;
  reversal: boolean;
};

function Passage({
  p,
  idea,
  strength,
  tags,
}: {
  p: EchoPassage;
  idea?: ChapterIdea;
  strength?: EchoStrength;
  tags: LinkTags;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Link href={p.href} className={REF}>
          {p.label}
        </Link>
        <StrengthBadge strength={strength} />
        {tags.prophecy && <TagBadge label="Prophecy" tip={TAG_TIP.prophecy} />}
        {tags.promise && (
          <TagBadge label="Promise" tip={TAG_TIP[tags.promise]} />
        )}
        {tags.law && <TagBadge label="Law" tip={TAG_TIP[tags.law]} />}
        {tags.foreshadow && (
          <TagBadge label="Foreshadowing" tip={TAG_TIP.foreshadow} />
        )}
        {tags.same && <TagBadge label="Same story" tip={TAG_TIP.same} />}
        {tags.reversal && <TagBadge label="Reversal" tip={TAG_TIP.reversal} />}
        <StoryTag idea={idea} size={24} />
      </div>
      <Verses label={p.label} verses={p.verses} />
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

/** On phones, a verse block's wash: its book's leather, faint, with a ruled edge of it. */
const WASH = "max-md:rounded-sm max-md:border-l-4 max-md:p-(--space-3)";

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
  count: React.ReactNode;
}) {
  const cover = id ? coverOf(id) : undefined;
  const era = getContent().books.find((b) => b.osis === osis)?.storyPlace as
    EraId | undefined;
  /*
   * The name, its count and the swap sit in the foot of the picture over a
   * soft dark glow, beside the leather book (Rob, 2026-12-13). The name's
   * link stretches over the whole picture; the swap sits above it.
   */
  const label = (
    <>
      <span className="block font-read text-read-1 leading-tight font-medium text-pretty sm:truncate sm:text-read-2">
        {name}
      </span>
      <span className="block type-ui-caption tabular-nums opacity-80">
        {count}
      </span>
    </>
  );
  return (
    <div className="group relative min-w-0 sm:pb-(--space-6)">
      <div className="relative">
        <BookCover
          cover={cover}
          sizes="(min-width: 768px) 24rem, 45vw"
          className="aspect-[3/2] w-full rounded-md transition-shadow group-hover:shadow-[0_0_0_1px_var(--rule-strong)]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 rounded-b-md bg-linear-to-t max-sm:hidden from-black/80 via-black/40 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-(--space-2) p-(--space-3) pl-[8.25rem] max-sm:hidden">
          {id ? (
            <Link
              href={`/read/${id}`}
              className="min-w-0 text-white [text-shadow:0_1px_10px_rgba(0,0,0,.85)] after:absolute after:inset-0 after:rounded-md group-hover:[&>span:first-child]:underline group-hover:[&>span:first-child]:decoration-white/50 group-hover:[&>span:first-child]:underline-offset-4 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus"
            >
              {label}
            </Link>
          ) : (
            <div className="min-w-0 text-white [text-shadow:0_1px_10px_rgba(0,0,0,.85)]">
              {label}
            </div>
          )}
          <div className="relative z-10 mr-(--space-2) mb-(--space-2) shrink-0">
            {swap}
          </div>
        </div>
        {/* the book's leather cover from My Journey, standing askew on its picture; on phones it rests inside the picture's corner */}
        <span
          className="pointer-events-none absolute bottom-1 left-1 origin-bottom-left scale-[.42] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-0! sm:-bottom-(--space-6) sm:left-(--space-4) sm:scale-100 motion-reduce:transition-none"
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
      </div>
      {/* on phones the name, count and swap sit under the picture, where there's room to read them */}
      <div className="mt-(--space-2) flex items-start justify-between gap-1 sm:hidden">
        {id ? (
          <Link href={`/read/${id}`} className="min-w-0 text-ink">
            {label}
          </Link>
        ) : (
          <div className="min-w-0 text-ink">{label}</div>
        )}
        <div className="shrink-0">{swap}</div>
      </div>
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
  const { book, other, otherId } = found;
  const mine = chapterIdeas(book.osis);
  const theirs = chapterIdeas(other.osis);
  const notes = otherId ? echoNotes(book.id, otherId) : {};
  const rated = otherId ? echoStrengths(book.id, otherId) : {};
  const tagged = otherId ? echoTags(book.id, otherId) : null;
  /* each link with its rating, real calls first so a row's dividers fall right whichever view is on */
  const rows = found.rows.map((r) => {
    const links = r.links
      .map((l) => {
        const key = `${r.from.label} > ${l.label}`;
        const tags: LinkTags = {
          prophecy: !!tagged?.prophecy.has(key),
          promise: tagged?.promise[key],
          law: tagged?.law[key],
          foreshadow: !!tagged?.foreshadow.has(key),
          same: !!tagged?.same.has(key),
          reversal: !!tagged?.reversal.has(key),
        };
        return { ...l, strength: rated[key], tags };
      })
      .sort(
        (a, b) => Number(isLoose(a.strength)) - Number(isLoose(b.strength)),
      );
    return { ...r, links, loose: links.every((l) => isLoose(l.strength)) };
  });
  const shownRows = rows.filter((r) => !r.loose);
  const links = rows.reduce((a, r) => a + r.links.length, 0);
  const shownLinks = rows.reduce(
    (a, r) => a + r.links.filter((l) => !isLoose(l.strength)).length,
    0,
  );
  const passages = (all: boolean) =>
    new Set(
      rows.flatMap((r) =>
        r.links.filter((l) => all || !isLoose(l.strength)).map((l) => l.label),
      ),
    ).size;
  const plural = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;
  const info = (osis: string) => BOOKS.find((b) => b.osis === osis);
  const mineOut = echoCounts(book.osis);
  const leftPicks: SwapPick[] = visibleBooks()
    .filter((b) => b.osis !== other.osis)
    .map((b) => ({
      osis: b.osis,
      name: b.title,
      testament: info(b.osis)?.testament ?? "OT",
      href: `/read/${b.id}/echoes/${bookSlug(other)}`,
      count: echoCounts(b.osis)[other.osis] ?? 0,
    }));
  const rightPicks: SwapPick[] = BOOKS.filter((b) => b.osis !== book.osis).map(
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
  const shownChapters = new Set(shownRows.map((r) => r.from.chapter));
  /*
   * On phones the two books' verses stack, so each wears a wash of its own
   * leather, as on its cover up top (Rob, 2026-12-13); two books bound alike
   * take the next leather for the right side.
   */
  const toneKeys = Object.keys(COVER_TONE);
  const leftKey = spineArt(book.osis, true);
  let rightKey = spineArt(other.osis, true);
  if (rightKey === leftKey)
    rightKey = toneKeys[(toneKeys.indexOf(leftKey) + 1) % toneKeys.length];
  const washes = {
    "--wash-a": (COVER_TONE[leftKey] ?? COVER_TONE["dark-1"])[0],
    "--wash-b": (COVER_TONE[rightKey] ?? COVER_TONE["dark-2"])[0],
  } as React.CSSProperties;

  return (
    <div className="relative pb-16" style={washes}>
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
          count={
            <Two
              shown={plural(shownRows.length, "verse", "verses")}
              all={plural(rows.length, "verse", "verses")}
            />
          }
          tilt={-4}
          swap={
            <SwapBook current={book.osis} side={book.title} picks={leftPicks} />
          }
          badge={
            <>
              <span className="absolute top-1/2 right-0 z-10 grid size-14 translate-x-[calc(50%+var(--space-4)/2)] -translate-y-1/2 place-items-center rounded-full border-2 border-gilt bg-surface-raised text-center shadow-raised ring-4 ring-surface-raised/60 sm:size-20 max-sm:ring-2 md:translate-x-[calc(50%+var(--space-6)/2)]">
                <span className="leading-none">
                  <span className="block font-read text-lg font-medium text-ink tabular-nums sm:text-read-2">
                    <Two shown={shownLinks} all={links} />
                  </span>
                  <span className="-mt-0.5 block font-sans text-[8px] tracking-[0.12em] sm:-mt-1.5 text-ink-muted uppercase sm:text-[10px]">
                    <Two
                      shown={shownLinks === 1 ? "link" : "links"}
                      all={links === 1 ? "link" : "links"}
                    />
                  </span>
                </span>
              </span>
              {flip && (
                <Link
                  href={flip}
                  aria-label={`Swap sides: ${other.name} and ${book.title}`}
                  title="Swap sides"
                  className="pointer-events-auto absolute top-[calc(50%+2rem)] right-0 z-10 grid size-8 sm:top-auto sm:bottom-(--space-3) sm:size-9 translate-x-[calc(50%+var(--space-4)/2)] place-items-center rounded-full border border-rule bg-surface-raised text-ink-muted hover:border-gilt hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:translate-x-[calc(50%+var(--space-6)/2)]"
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
          count={
            <Two
              shown={plural(passages(false), "passage", "passages")}
              all={plural(passages(true), "passage", "passages")}
            />
          }
          tilt={-4}
          swap={
            <SwapBook
              current={other.osis}
              side={other.name}
              picks={rightPicks}
            />
          }
        />
      </div>
      {/* what the page holds, where it comes from, and where to jump: one band before the echoes (Rob, 2026-12-13),
          held at the top while reading so the chapters and the way back up are always to hand */}
      <div className="sticky top-0 z-20 mt-(--space-6) border-y border-rule bg-page/95 py-(--space-3) backdrop-blur-sm md:px-(--space-5)">
        <div className="flex flex-wrap items-baseline justify-between gap-x-(--space-6) gap-y-(--space-2)">
          <p className="font-read text-read-1 leading-read-tight text-pretty text-ink">
            <Two
              shown={plural(shownRows.length, "verse", "verses")}
              all={plural(rows.length, "verse", "verses")}
            />{" "}
            of {book.title},{" "}
            <Two
              shown={plural(shownLinks, "link", "links")}
              all={plural(links, "link", "links")}
            />{" "}
            into {other.name}.
            <a
              href="#source"
              aria-label="Where the links come from"
              className="ml-0.5 align-super font-sans text-xs text-ink-muted no-underline hover:text-ink"
            >
              *
            </a>
          </p>
          <div className="flex w-full min-w-0 items-center gap-2">
            {chapters.length > 1 && (
              <ChapterJumps
                label={`${book.title} chapters`}
                chapters={
                  shownChapters.size > 0
                    ? chapters.filter((c) => shownChapters.has(c))
                    : chapters
                }
              />
            )}
            <a
              href="#"
              data-tip="Back to the top"
              className="grid size-7 shrink-0 place-items-center rounded-full border border-rule bg-surface-raised text-ink hover:border-gilt focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <ArrowUp aria-hidden className="size-3.5" />
              <span className="sr-only">Back to the top</span>
            </a>
            <EchoReach className="ml-auto shrink-0" />
            <SiteTranslationSwitch
              small
              label="Bible text for every passage"
              className="shrink-0"
            />
          </div>
        </div>
      </div>

      {shownRows.length === 0 && (
        <p className="mt-(--space-6) max-w-prose font-read text-read-0 leading-read text-pretty text-ink-muted italic [html[data-echo-loose]_&]:hidden md:px-(--space-5)">
          {book.title} and {other.name} share no quotes or allusions, only
          topics and words. Choose All links above to see them.
        </p>
      )}
      {chapters.map((c) => (
        <section
          key={c}
          id={`ch-${c}`}
          className={`mt-(--space-6) scroll-mt-40 ${shownChapters.has(c) ? "" : LOOSE}`}
        >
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
                  className={`${PANEL_RAISED} ${r.loose ? LOOSE_GRID : "grid"} grid-cols-1 gap-x-(--space-6) gap-y-(--space-3) p-(--space-3) md:grid-cols-2 md:gap-y-(--space-4) md:p-(--space-5)`}
                >
                  <ConnectNotes
                    notes={r.links.flatMap((l) => {
                      const n = notes[`${r.from.label} > ${l.label}`];
                      /* a loose link stands bare, for the reader to judge */
                      return n && !isLoose(l.strength)
                        ? [{ label: l.label, text: n }]
                        : [];
                    })}
                    many={
                      r.links.filter((l) => !isLoose(l.strength)).length > 1
                    }
                  />
                  <div
                    className={`${WASH} max-md:border-(--wash-a) max-md:bg-[color-mix(in_oklab,var(--wash-a)_10%,transparent)]`}
                  >
                    <Link href={r.from.href} className={REF}>
                      {r.from.label}
                    </Link>
                    <Verses label={r.from.label} verses={[r.from]} />
                  </div>
                  <div
                    className={`${WASH} max-md:border-(--wash-b) max-md:bg-[color-mix(in_oklab,var(--wash-b)_10%,transparent)] md:relative md:before:absolute md:before:inset-y-0 md:before:left-[calc(var(--space-6)/-2)] md:before:w-px md:before:bg-rule`}
                  >
                    {/* distinct passages parted as in a QuoteStack (Rob, 2026-12-13) */}
                    {r.links.map((l, i) => (
                      <div
                        key={l.label}
                        className={isLoose(l.strength) ? LOOSE : undefined}
                      >
                        {i > 0 && <QuoteDivider />}
                        <Passage
                          p={l}
                          idea={theirs.get(l.verses[0]?.chapter ?? 0)}
                          strength={l.strength}
                          tags={l.tags}
                        />
                      </div>
                    ))}
                  </div>
                </li>
              ))}
          </ol>
        </section>
      ))}
      {/* where the links come from: a footnote, not a lead-in (Rob, 2026-12-13) */}
      <p
        id="source"
        className="mt-(--space-7) max-w-prose scroll-mt-24 border-t border-rule pt-(--space-3) type-ui-caption text-ink-muted md:px-(--space-5)"
      >
        <span aria-hidden>* </span>Cross-references from OpenBible.info, kept
        where readers voted them useful, each then read and rated. Quotes and
        allusions, where one book calls on the other, show with a note on how
        they connect; links that only share a topic or a word wait behind All
        links, bare, for you to judge. Prophecy marks a passage the New
        Testament, or long Christian reading, takes as pointing to Jesus;
        Promise, God keeping His word, for good or ill; Law, a law of Moses kept
        or broken; Foreshadowing, something the New Testament or long Christian
        reading takes as a picture of Jesus; Same story, one event told twice;
        Reversal, a later passage turning an earlier one around.{" "}
        {speechLegend()}
      </p>
    </div>
  );
}
