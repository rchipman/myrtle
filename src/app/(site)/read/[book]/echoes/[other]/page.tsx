import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import {
  pairEchoes,
  type EchoPassage,
  type EchoVerse,
} from "@/lib/bible/xrefs";
import { visibleBook, visibleBooks } from "@/lib/content/site-content";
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
  return rows.length > 0 ? { book, other, rows } : undefined;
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

function Passage({ p }: { p: EchoPassage }) {
  return (
    <div>
      <Link href={p.href} className={REF}>
        {p.label}
      </Link>
      <Verses verses={p.verses} />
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
  const { book, other, rows } = found;
  const links = rows.reduce((a, r) => a + r.links.length, 0);
  const chapters = [...new Set(rows.map((r) => r.from.chapter))];

  return (
    <div className="pb-16">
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
      <p className="mt-(--space-4) max-w-prose font-read text-read-1 leading-read-tight text-pretty text-ink-muted">
        {links} {links === 1 ? "link" : "links"} from {rows.length}{" "}
        {rows.length === 1 ? "verse" : "verses"} of {book.title} to {other.name}
        , each beside the verses it points to.
      </p>
      <p className="mt-(--space-2) max-w-prose type-ui-caption text-ink-muted">
        Cross-references from OpenBible.info, kept where readers voted them
        useful. They link verses by theme and wording, so most are echoes rather
        than quotations. Where a verse has more than one link, the most voted
        comes first.
      </p>

      {chapters.length > 1 && (
        <nav aria-label="Chapters" className="mt-(--space-5)">
          <p className="type-ui-caption text-ink-muted">Chapters</p>
          <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-sans text-sm tabular-nums">
            {chapters.map((c) => (
              <li key={c}>
                <a
                  href={`#ch-${c}`}
                  className="text-ink underline decoration-rule underline-offset-4 hover:decoration-ink"
                >
                  {c}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mt-(--space-6) hidden grid-cols-2 gap-x-(--space-6) px-(--space-5) md:grid">
        <p className="type-ui-label-s text-ink-muted">{book.title}</p>
        <p className="type-ui-label-s text-ink-muted">{other.name}</p>
      </div>

      {chapters.map((c) => (
        <section key={c} id={`ch-${c}`} className="mt-(--space-6) scroll-mt-24">
          <h2 className="type-ui-heading text-ink">
            {book.title} {c}
          </h2>
          <ol className="mt-(--space-3) space-y-(--space-3)">
            {rows
              .filter((r) => r.from.chapter === c)
              .map((r) => (
                <li
                  key={r.from.verse}
                  className={`${PANEL_RAISED} grid grid-cols-1 gap-x-(--space-6) gap-y-(--space-4) p-(--space-5) md:grid-cols-2`}
                >
                  <div>
                    <Link href={r.from.href} className={REF}>
                      {r.from.label}
                    </Link>
                    <Verses verses={[r.from]} />
                  </div>
                  <div className="space-y-(--space-4) max-md:border-t max-md:border-rule max-md:pt-(--space-4) md:border-l md:border-rule md:pl-(--space-6)">
                    {r.links.map((l) => (
                      <Passage key={l.label} p={l} />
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
