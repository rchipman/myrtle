import type { Metadata } from "next";
import Link from "next/link";
import { Bookshelf } from "@/components/myrtle/bookshelf";
import { ReadingDesk } from "@/components/myrtle/reading-desk";
import { RuledHeading } from "@/components/myrtle/ornament";
import { PathChoiceCard, pathAward } from "@/components/path/path-choice-card";
import { bibleHref } from "@/lib/bible/bible-href";
import { bookSlug } from "@/lib/bible/books";
import { DEBATED, storyArc } from "@/lib/content/arc";
import { visiblePath } from "@/lib/content/paths";
import { shelfGroups, threads, type Thread } from "@/lib/content/shelf";
import { journeyAwards, visibleBooks } from "@/lib/content/site-content";
import { CARD } from "@/lib/ui";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Read",
  description:
    "Every book of the Bible, its arcs and its big ideas, boiled down.",
};

const LINK =
  "text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink";

const Draft = () => (
  <span className="ml-2 rounded-sm border border-dashed border-ink-muted px-1 align-middle font-ui text-xs font-normal tracking-normal text-ink-muted normal-case">
    draft
  </span>
);

const VERSIONS = [
  {
    id: "BSB",
    name: "Berean Standard Bible",
    text: "A modern English translation made straight from the Hebrew, Aramaic and Greek. Its makers gave it to the public domain in 2023, so anyone may use it freely. It is the text Myrtle shows first, and Bob Souer reads it aloud.",
  },
  {
    id: "KJV",
    name: "King James Version",
    text: "The English Bible of 1611, the one whose phrases fill English speech. Most printings today follow the 1769 edition. Switch to it from the My Journey menu; LibriVox volunteers read it aloud.",
  },
];

export default function Page() {
  const groups = shelfGroups();
  const books = groups.flatMap((g) => g.books);
  const written = new Map(visibleBooks().map((b) => [b.osis, b.id]));
  const arc = storyArc();
  const { themes, people } = threads(8);
  const path = visiblePath("how-we-got-the-bible");
  return (
    <div className="space-y-(--space-7) pb-16">
      <header className="max-w-2xl pt-6">
        <h1 className="type-headline-l">Read</h1>
        <p className="mt-3 type-lead text-ink-muted">
          The whole Bible on one shelf. Take a book down, then choose how to
          dive in: its key ideas one at a time, or the Bible text itself.
        </p>
        <p className="mt-3 type-ui-body text-ink-muted">
          Looking for a name or a word?{" "}
          <Link href="/glossary" className={LINK}>
            The glossary
          </Link>{" "}
          has everyone and everything, A to Z. Or read{" "}
          <Link href="/bible" className={LINK}>
            the Bible itself
          </Link>
          , chapter by chapter.
        </p>
      </header>

      <Bookshelf groups={groups} />

      <ReadingDesk books={books} />

      <section aria-labelledby="arc" className="space-y-(--space-5)">
        <RuledHeading id="arc">The story, in order</RuledHeading>
        <p className="max-w-prose type-ui-body text-ink-muted">
          The shelf keeps the books in Bible order. Here they are in story order
          instead: each book sits in the age it tells of, or the age it was
          written in. Books in bold are written up on Myrtle.
        </p>
        <ol className="grid gap-(--space-4) sm:grid-cols-2 lg:grid-cols-3">
          {arc.map((era, i) => (
            <li key={era.id} className={cn(CARD, "font-ui text-sm")}>
              <p className="type-ui-overline text-ink-muted">
                {i + 1}
                {era.when && <> · {era.when}</>}
              </p>
              <h3 className="mt-1 font-reading text-xl font-medium">
                {era.label}
              </h3>
              <p className="mt-(--space-2) leading-relaxed">
                {era.books.map((b, j) => {
                  const id = written.get(b.osis);
                  return (
                    <span key={b.osis}>
                      {j > 0 && ", "}
                      <Link
                        href={id ? `/read/${id}/open` : bibleHref(b.osis, 1)}
                        className={cn(
                          "underline decoration-rule underline-offset-4 hover:decoration-ink",
                          id ? "font-semibold text-ink" : "text-ink-muted",
                        )}
                      >
                        {b.name}
                      </Link>
                      {DEBATED.has(bookSlug(b)) && (
                        <sup className="text-ink-muted" title="Date debated">
                          *
                        </sup>
                      )}
                    </span>
                  );
                })}
              </p>
            </li>
          ))}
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
            The ideas and people that turn up again and again across the books
            Myrtle has written up so far.
          </p>
          <div className="grid gap-(--space-5) md:grid-cols-2">
            <ThreadList title="Themes" items={themes} />
            <ThreadList title="People" items={people} />
          </div>
        </section>
      )}

      <section aria-labelledby="versions" className="space-y-(--space-5)">
        <RuledHeading id="versions">The Bibles we read from</RuledHeading>
        <ul className="grid gap-(--space-4) md:grid-cols-2">
          {VERSIONS.map((v) => (
            <li key={v.id} className={cn(CARD, "font-ui text-sm")}>
              <p className="type-ui-overline text-ink-muted">{v.id}</p>
              <h3 className="mt-1 font-reading text-xl font-medium">
                {v.name}
              </h3>
              <p className="mt-(--space-2) leading-relaxed">{v.text}</p>
            </li>
          ))}
        </ul>
        <p className="max-w-prose type-ui-caption text-ink-muted">
          Where a reading exists, you can follow along word by word as it plays.
          More on where the text comes from on{" "}
          <Link href="/about/sources" className={LINK}>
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
        <div className="grid gap-(--space-5) md:grid-cols-[3fr_2fr] md:items-start">
          <div className="max-w-prose space-y-(--space-3) font-ui leading-relaxed">
            <p>
              The Bible is not one book but a library, written by many hands
              over more than a thousand years, in Hebrew, Aramaic and Greek.
              Some of it was told aloud for generations before anyone wrote it
              down.
            </p>
            <p>
              Scribes copied it by hand, again and again. Communities slowly
              agreed on which writings belonged: the Jewish scriptures took
              their settled shape over centuries, and Christians largely agreed
              on the New Testament&rsquo;s 27 books by the late 300s AD.
              Catholic and Orthodox Bibles also keep a few books that Protestant
              Bibles leave out.
            </p>
            <p>
              Today&rsquo;s translations are made from the oldest copies
              scholars can find, some of them, like the Dead Sea Scrolls, more
              than two thousand years old.
            </p>
          </div>
          {path && (
            <PathChoiceCard
              path={path}
              award={pathAward(journeyAwards(), path.id)}
              headingLevel={3}
            />
          )}
        </div>
      </section>
    </div>
  );
}

function ThreadList({ title, items }: { title: string; items: Thread[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="type-ui-overline text-ink-muted">{title}</h3>
      <ul className="mt-(--space-2) divide-y divide-rule border-y border-rule">
        {items.map((t) => (
          <li key={t.key} className="py-(--space-2) font-ui text-sm">
            <Link
              href={`/glossary#${t.key}`}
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
                    href={`/read/${b.id}/open`}
                    className="hover:text-ink hover:underline"
                  >
                    {b.name}
                  </Link>
                </span>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
