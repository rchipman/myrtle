import {
  BookCopy,
  BookOpenText,
  Crown,
  Ear,
  Feather,
  Languages,
  Library,
  Mic,
  Printer,
  Search,
  type LucideIcon,
} from "lucide-react";
import { glossed } from "@/components/myrtle/glossed";
import type { Metadata } from "next";
import { glossaryListHref } from "@/lib/glossary-letters";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { CoverFan } from "@/components/myrtle/cover-fan";
import { BibleNumbers } from "@/components/bible/bible-numbers";
import { bibleStats } from "@/lib/bible/stats";
import { bibleTally } from "@/lib/content/book-tally";
import { Bookshelf } from "@/components/myrtle/bookshelf";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { getPortrait } from "@/lib/art";
import { Medallion, ThemeMedallion } from "@/components/myrtle/theme-medallion";
import { ReadingDesk } from "@/components/myrtle/reading-desk";
import { RuledHeading } from "@/components/myrtle/ornament";
import { PathChoiceCard, pathAward } from "@/components/path/path-choice-card";
import { bibleHref } from "@/lib/bible/bible-href";
import { BOOK_BY_OSIS, bookSlug, type BookInfo } from "@/lib/bible/books";
import { DEBATED, storyArc } from "@/lib/content/arc";
import { visiblePath } from "@/lib/content/paths";
import { shelfGroups, threads, type Thread } from "@/lib/content/shelf";
import { journeyAwards, visibleBooks } from "@/lib/content/site-content";
import { CARD, CARD_LINK } from "@/lib/ui";
import { EraSketch } from "@/components/myrtle/era-sketch";
import { canonGenre } from "@/lib/content/read";
import type { EraId } from "@/lib/story";
import { cn } from "@/lib/cn";
import { DraftBadge } from "@/components/myrtle/draft-badge";

export const metadata: Metadata = {
  // the page for "books of the Bible in order" (seo-titles-round-2)
  title: "The 66 books of the Bible, each summarized",
  ...canonical("/read"),
  description:
    "Every book of the Bible, its arcs and its big ideas, boiled down.",
};

const LINK = "text-ink link-underline";

const Draft = () => <DraftBadge className="ml-2" />;

const VERSIONS = [
  {
    id: "BSB",
    name: "Berean Standard Bible",
    text: "A modern English translation made straight from the Hebrew, Aramaic and Greek. Its makers gave it to the public domain in 2023, so anyone may use it freely. It is the text Myrtle shows first.",
    narrator: {
      name: "Bob Souer",
      about:
        "A narrator from near Pittsburgh who spent about 30 years in radio. His audiobooks have won an Audie Award and several Earphones Awards. He recorded the whole BSB and gave the reading to the public domain, which is why you can hear it here.",
      href: "https://bobsouer.com/",
    },
  },
  {
    id: "KJV",
    name: "King James Version",
    text: "The English Bible of 1611, the one whose phrases fill English speech. Most printings today follow the 1769 edition. Switch to it from the My Journey menu.",
    narrator: {
      name: "Michael Armenta",
      about:
        "A LibriVox volunteer who read the whole King James Bible. LibriVox readers record books that are free to everyone and give their readings away too, so the recording belongs to the public.",
      href: "https://librivox.org/",
    },
  },
];

/** How the Bible came to be, step by step (draft, Rob 2026-12-08). */
const CAME_TO_BE: Array<{
  when: string;
  title: string;
  text: string;
  icon: LucideIcon;
  /** Its sketch medallion, placeholder-canon-<sketch> (Rob, 2026-12-08). */
  sketch: string;
}> = [
  {
    when: "Before writing",
    title: "Told aloud",
    text: "Many of the stories were likely passed on by word of mouth for generations, in families, at feasts and at shrines, before anyone wrote them down.",
    icon: Ear,
    sketch: "told-aloud",
  },
  {
    when: "About 1000 BC to AD 100",
    title: "Written down",
    text: "Poets, prophets, priests, historians and apostles wrote over more than a thousand years. Scholars debate when the oldest parts took written form.",
    icon: Feather,
    sketch: "written-down",
  },
  {
    when: "From the 200s BC",
    title: "Put into Greek",
    text: "Jews in Egypt translated their scriptures into Greek, the common language of the day. This Greek Bible, the Septuagint, is the one the first Christians often quoted.",
    icon: Languages,
    sketch: "greek",
  },
  {
    when: "AD 367",
    title: "The 27 books listed",
    text: "Bishop Athanasius of Alexandria listed the 27 books of the New Testament we know today. Christians had used most of them for centuries; councils soon agreed. The Jewish scriptures had settled into shape over the centuries before.",
    icon: Library,
    sketch: "canon",
  },
  {
    when: "About AD 600 to 1000",
    title: "Copied with care",
    text: "Jewish scribes called the Masoretes copied the Hebrew text letter by letter and added marks for its vowels. Their work stands behind every Old Testament today.",
    icon: BookCopy,
    sketch: "masoretes",
  },
  {
    when: "About 1455",
    title: "Printed",
    text: "Gutenberg's press printed a Latin Bible, and soon Bibles were being printed in the languages people spoke at home.",
    icon: Printer,
    sketch: "printed",
  },
  {
    when: "1611",
    title: "The King James Version",
    text: "Forty-seven scholars, working for King James I, made the English Bible whose phrases still fill English speech.",
    icon: Crown,
    sketch: "kjv",
  },
  {
    when: "1947",
    title: "The Dead Sea Scrolls found",
    text: "Shepherds near the Dead Sea found jars of scrolls, some more than two thousand years old: Hebrew copies about a thousand years older than any known before.",
    icon: Search,
    sketch: "scrolls",
  },
  {
    when: "Today",
    title: "Your translation",
    text: "Translators work from the oldest copies scholars can find and compare them line by line. Catholic and Orthodox Bibles also keep a few books that Protestant Bibles leave out.",
    icon: BookOpenText,
    sketch: "today",
  },
];

export default function Page() {
  const groups = shelfGroups();
  const books = groups.flatMap((g) => g.books);
  const written = new Map(visibleBooks().map((b) => [b.osis, b.id]));
  const arc = storyArc();
  const { themes, people } = threads(8);
  const path = visiblePath("how-we-got-the-bible");
  const tally = bibleTally(
    visibleBooks().map((b) => ({
      id: b.id,
      osis: b.osis,
      name: BOOK_BY_OSIS.get(b.osis)?.name ?? b.osis,
      chapters: BOOK_BY_OSIS.get(b.osis)?.chapters ?? 0,
    })),
  );
  // names and words marked, once each down the page (Rob, 2026-12-08)
  const say = glossed(
    [...VERSIONS.map((v) => v.text), ...CAME_TO_BE.map((s) => s.text)],
    "read",
  );
  return (
    <div className="space-y-(--space-7) pb-16">
      <h1 className="sr-only">Read</h1>
      <div className="pt-6">
        <ReadingDesk books={books} />
      </div>

      <div className="space-y-(--space-3)">
        <Bookshelf groups={groups} />
        <p className="max-w-prose type-ui-caption text-ink-muted">
          Take a book down to read its key ideas one at a time, or{" "}
          <Link href="/bible" className={LINK}>
            the text itself
          </Link>
          . Looking for a name or a word?{" "}
          <Link href="/glossary" className={LINK}>
            The glossary
          </Link>{" "}
          has it, A to Z.
        </p>
      </div>

      <section aria-labelledby="arc" className="space-y-(--space-5)">
        <RuledHeading id="arc">The story, in order</RuledHeading>
        <p className="max-w-prose type-ui-body text-ink-muted">
          The shelf keeps the books in Bible order. Here they are in story order
          instead: each book sits in the age it tells of, or the age it was
          written in.{" "}
          <Link href="/eras" className={LINK}>
            The Bible timeline
          </Link>{" "}
          gives each age its dates.
        </p>
        <ol className="grid grid-cols-1 gap-(--space-4) sm:grid-cols-2 lg:grid-cols-3">
          {arc.map((era, i) => {
            return (
              <li
                key={era.id}
                className={cn(
                  CARD_LINK,
                  "group relative overflow-hidden p-0 font-ui text-sm",
                )}
              >
                {/* each era card opens its era, with the era's own sketch
                    behind the books (Rob, 2026-12-21: "these cards should
                    link to the eras, and probably use the era sketches") */}
                <div className="relative border-b border-rule bg-surface-sunken">
                  <EraSketch
                    era={era.id}
                    className="h-full bg-cover opacity-45 mask-b-from-60% dark:opacity-25"
                  />
                  <CoverFan books={fanOf(era.id, era.books, written)} />
                </div>
                <div className="p-(--space-5)">
                  <p className="type-kicker text-ink">
                    {i + 1}
                    {era.when && <> · {era.when}</>}
                  </p>
                  <h3 className="mt-1 font-reading text-xl font-medium group-hover:underline">
                    <Link
                      href={`/eras/${era.id}`}
                      className="outline-none after:absolute after:inset-0 after:z-1 after:content-['']"
                    >
                      {era.label}
                    </Link>
                  </h3>
                  <p className="mt-(--space-2) leading-relaxed text-ink-muted">
                    {era.books.map((b, k) => {
                      const id = written.get(b.osis);
                      return (
                        <span key={b.osis}>
                          {k > 0 && <span aria-hidden> · </span>}
                          <Link
                            href={id ? `/read/${id}` : bibleHref(b.osis, 1)}
                            className={cn(
                              "relative z-2 hover:underline",
                              id && "font-semibold text-ink",
                            )}
                          >
                            {b.name}
                          </Link>
                          {DEBATED.has(bookSlug(b)) && (
                            <sup data-tip="Date debated">*</sup>
                          )}
                        </span>
                      );
                    })}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="max-w-prose type-ui-caption text-ink-muted">
          * Scholars disagree about when these books are set or were written, so
          they sit where the most common view puts them. Dates before the kings
          are traditional and marked &ldquo;about&rdquo;; many historians would
          place them differently, or not at all.
        </p>
      </section>

      {(themes.length > 0 || people.length > 0) && (
        <section aria-labelledby="threads" className="space-y-(--space-5)">
          <RuledHeading id="threads">Threads through the books</RuledHeading>
          <p className="max-w-prose type-ui-body text-ink-muted">
            The ideas and people that turn up again and again across the books.
          </p>
          <div className="grid grid-cols-1 gap-(--space-5) md:grid-cols-2">
            <ThreadList title="Themes" items={themes} />
            <ThreadList title="People" items={people} portraits />
          </div>
        </section>
      )}

      <section aria-labelledby="versions" className="space-y-(--space-5)">
        <RuledHeading id="versions">The Bibles we read from</RuledHeading>
        <ul className="grid grid-cols-1 gap-(--space-4) md:grid-cols-2">
          {VERSIONS.map((v) => (
            <li key={v.id} className={cn(CARD, "font-ui text-sm")}>
              <p className="type-kicker text-ink">{v.id}</p>
              <h3 className="mt-1 font-reading text-xl font-medium">
                {v.name}
              </h3>
              <p className="mt-(--space-2) leading-relaxed">
                {say[VERSIONS.indexOf(v)]}
              </p>
              <div className="mt-(--space-4) flex gap-(--space-3) border-t border-rule pt-(--space-4)">
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-sunken text-ink-muted"
                >
                  <Mic className="size-5" strokeWidth={1.5} />
                </span>
                <div>
                  <p className="font-reading text-lg font-medium">
                    <span className="sr-only">Read aloud by </span>
                    {v.narrator.name}
                  </p>
                  <p className="mt-1 leading-relaxed text-ink-muted">
                    {v.narrator.about}{" "}
                    <a
                      href={v.narrator.href}
                      target="_blank"
                      rel="noreferrer"
                      className={LINK}
                    >
                      {new URL(v.narrator.href).hostname}
                    </a>
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="max-w-prose type-ui-caption text-ink-muted">
          Where a reading exists, you can follow along word by word as it plays.
          More on where the text comes from on{" "}
          <Link href="/sources" className={LINK}>
            our sources page
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="canon" className="space-y-(--space-5)">
        <RuledHeading id="canon">
          How the Bible came to be
          <Draft />
        </RuledHeading>
        <div className="grid grid-cols-1 gap-(--space-6) lg:grid-cols-[3fr_2fr] lg:items-start">
          <div className="max-w-prose">
            <p className="font-ui leading-relaxed">
              The Bible is not one book but a library, written by many hands
              over more than a thousand years, in Hebrew, Aramaic and Greek.
              Here is how it reached you.
            </p>
            {/* the line runs medallion to medallion and stops at the last
                (Rob, 2026-12-20: "the last ... should not extend the line") */}
            <ol className="mt-(--space-5) space-y-(--space-5)">
              {CAME_TO_BE.map((step, i) => (
                <li
                  key={step.title}
                  className="relative flex gap-(--space-4) not-last:before:absolute not-last:before:top-14 not-last:before:-bottom-(--space-5) not-last:before:left-[27px] not-last:before:w-0.5 not-last:before:bg-gilt/40"
                >
                  <StepMedallion step={step} />
                  <div className="min-w-0 pt-0.5 font-ui text-sm">
                    <p className="type-kicker text-ink">{step.when}</p>
                    <h3 className="mt-0.5 font-reading text-lg font-medium">
                      {step.title}
                    </h3>
                    <p className="mt-1 leading-relaxed text-ink-muted">
                      {say[VERSIONS.length + i]}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          {path && (
            <div className="lg:sticky lg:top-24">
              <PathChoiceCard
                path={path}
                award={pathAward(journeyAwards(), path.id)}
                headingLevel={3}
              />
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby="numbers"
        className="scroll-mt-28 space-y-(--space-5)"
      >
        <RuledHeading id="numbers">The Bible by the numbers</RuledHeading>
        <BibleNumbers stats={bibleStats()} tally={tally} />
      </section>
    </div>
  );
}

function ThreadList({
  title,
  items,
  portraits = false,
}: {
  title: string;
  items: Thread[];
  portraits?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="type-ui-heading text-ink">{title}</h3>
      <ul className="mt-(--space-2) divide-y divide-rule border-t border-rule">
        {items.map((t) => (
          <li
            key={t.key}
            className="flex gap-(--space-3) py-(--space-2) font-ui text-sm"
          >
            {portraits ? (
              t.portrait ? (
                <Portrait id={t.portrait} size={44} />
              ) : (
                <PortraitPlaceholder size={44} kind="person" />
              )
            ) : (
              <ThemeMedallion id={t.key.replace(/^theme-/, "")} />
            )}
            <div className="min-w-0 flex-1">
              <Link
                href={glossaryListHref(t.name, t.key)}
                className="font-reading text-lg font-medium hover:underline"
              >
                {t.name}
              </Link>
              <span className="ml-2 text-ink-muted tabular-nums">
                {t.books.length} {t.books.length === 1 ? "book" : "books"}
              </span>
              <p className="mt-0.5 text-ink-muted">
                {t.books.map((b, i) => (
                  <span key={b.id}>
                    {i > 0 && " · "}
                    <Link
                      href={`/read/${b.id}`}
                      className="hover:text-ink hover:underline"
                    >
                      {b.name}
                    </Link>
                  </span>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * An era's fan: its written books first, then the rest, in story order, up
 * to three, each in its leather cover.
 */
function fanOf(era: EraId, books: BookInfo[], written: Map<string, string>) {
  return books
    .map((b, i) => ({ b, i, r: written.has(b.osis) ? 0 : 1 }))
    .sort((x, y) => x.r - y.r || x.i - y.i)
    .slice(0, 3)
    .map(({ b }) => ({
      osis: b.osis,
      name: b.name,
      era,
      genre: canonGenre(b.osis),
    }));
}

/** A timeline step's sketch, or its icon when there is none. */
function StepMedallion({ step }: { step: (typeof CAME_TO_BE)[number] }) {
  const id = `placeholder-canon-${step.sketch}`;
  return getPortrait(id) ? (
    <Portrait id={id} size={56} variant="medallion" alt="" />
  ) : (
    <Medallion icon={step.icon} size={56} standin={`canon: ${step.sketch}`} />
  );
}
