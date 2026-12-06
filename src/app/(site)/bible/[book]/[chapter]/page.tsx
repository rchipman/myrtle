import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ChapterText } from "@/components/myrtle/chapter-text";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SPEECH_LEGEND } from "@/components/myrtle/speech-text";
import { BOOK_BY_OSIS, BOOKS, type BookInfo } from "@/lib/bible/books";
import { bibleHref, bookFromSlug, neighbours } from "@/lib/bible/bible-href";
import { chapterView } from "@/lib/content/bible-chapter";
import type { Translation } from "@/lib/content/schema";
import { FOCUS_QUIET } from "@/lib/ui";

const TRANSLATIONS: Array<{ id: Translation; credit: string }> = [
  { id: "BSB", credit: "Berean Standard Bible" },
  { id: "KJV", credit: "King James Version" },
];

/** The first chapter of every book is built ahead; the rest on first visit. */
export function generateStaticParams() {
  return BOOKS.map((b) => ({ book: b.osis.toLowerCase(), chapter: "1" }));
}

/** notFound() must return a real 404 (see read/[book]). */
export const instant = false;

function resolve(slug: string, ch: string): [BookInfo, number] | undefined {
  const book = bookFromSlug(slug);
  const chapter = Number(ch);
  if (!book || !Number.isInteger(chapter)) return undefined;
  if (chapter < 1 || chapter > book.chapters) return undefined;
  return [book, chapter];
}

export async function generateMetadata({
  params,
}: PageProps<"/bible/[book]/[chapter]">): Promise<Metadata> {
  const { book, chapter } = await params;
  const at = resolve(book, chapter);
  return at ? { title: `${at[0].name} ${at[1]}` } : {};
}

function ChapterNav({ osis, chapter }: { osis: string; chapter: number }) {
  const { prev, next } = neighbours(osis, chapter);
  const label = (c: { osis: string; chapter: number }) =>
    `${BOOK_BY_OSIS.get(c.osis)!.name} ${c.chapter}`;
  return (
    <nav
      aria-label="Chapters"
      className="flex items-center justify-between gap-2"
    >
      {prev ? (
        <Link href={bibleHref(prev.osis, prev.chapter)} className={FOCUS_QUIET}>
          <ArrowLeft aria-hidden className="size-4" />
          {label(prev)}
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={bibleHref(next.osis, next.chapter)} className={FOCUS_QUIET}>
          {label(next)}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      )}
    </nav>
  );
}

/**
 * One chapter of the Bible, BSB with a KJV switch (two radio buttons and CSS,
 * `.passage-switch`, so it works without JavaScript). Every person and place
 * the chapter names is underlined the first time each section names it.
 */
export default async function Page({
  params,
}: PageProps<"/bible/[book]/[chapter]">) {
  const { book: slug, chapter: ch } = await params;
  const at = resolve(slug, ch);
  if (!at) notFound();
  const [book, chapter] = at;
  return (
    <article className="mx-auto max-w-2xl pb-16">
      <header className="py-6">
        <Link
          href={`/bible#book-${book.osis.toLowerCase()}`}
          className="type-ui-label text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink"
        >
          {book.name}
        </Link>
        <h1 className="mt-1 type-headline-l">
          {book.name} {chapter}
        </h1>
      </header>
      <ChapterNav osis={book.osis} chapter={chapter} />
      <div className="passage-switch mt-6">
        <fieldset className="mb-6 flex items-center gap-3 font-sans text-xs">
          <legend className="sr-only">Translation</legend>
          <span className="inline-flex overflow-hidden rounded-full border border-rule">
            {TRANSLATIONS.map((t) => (
              <label key={t.id} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="translation"
                  value={t.id}
                  defaultChecked={t.id === "BSB"}
                  className="peer sr-only"
                />
                <span
                  title={t.credit}
                  className="block px-3 py-1 transition-colors peer-checked:bg-ink peer-checked:text-on-ink peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 hover:bg-surface-sunken peer-checked:hover:bg-ink"
                >
                  {t.id}
                </span>
              </label>
            ))}
          </span>
          <span className="text-ink-muted">{SPEECH_LEGEND}</span>
        </fieldset>
        {TRANSLATIONS.map((t) => {
          const { blocks, views } = chapterView(t.id, book.osis, chapter);
          return (
            <ReadingSurface key={t.id}>
              <div
                data-tr={t.id}
                lang="en"
                className="read-scripture text-read-0 leading-read"
              >
                <ChapterText
                  blocks={blocks}
                  views={views}
                  idPrefix={t.id.toLowerCase()}
                />
                <p className="mt-6 font-sans text-xs text-ink-muted">
                  {t.credit} ({t.id}). Names from STEPBible.org, CC BY 4.0.
                </p>
              </div>
            </ReadingSurface>
          );
        })}
      </div>
      <div className="mt-10">
        <ChapterNav osis={book.osis} chapter={chapter} />
      </div>
    </article>
  );
}
