import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  ChapterDone,
  type ArcMark,
  type ChapterDoneProps,
} from "@/components/bible/chapter-done";
import { ChapterPanel } from "@/components/bible/chapter-panel";
import { PanelToggle, ReaderShell } from "@/components/bible/reader-shell";
import { ChapterText } from "@/components/myrtle/chapter-text";
import { EscapeTo } from "@/components/shell/escape-to";
import { FocusBar } from "@/components/shell/focus-bar";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SPEECH_LEGEND } from "@/components/myrtle/speech-text";
import {
  BOOK_BY_OSIS,
  BOOKS,
  bookSlug,
  type BookInfo,
} from "@/lib/bible/books";
import { bibleHref, bookFromSlug, neighbours } from "@/lib/bible/bible-href";
import { chapterView } from "@/lib/content/bible-chapter";
import { chapterLinks } from "@/lib/content/chapter-links";
import type { Translation } from "@/lib/content/schema";
import {
  chapterQuiz,
  chapterQuizzes,
  journeyAwards,
  quizView,
} from "@/lib/content/site-content";
import { Quiz } from "@/components/progress/quiz";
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
      className="sticky bottom-0 z-30 -mx-6 mt-auto border-t border-rule bg-page/95 px-4 py-1.5 backdrop-blur-sm md:-mx-12 md:px-12"
    >
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-2">
        {prev ? (
          <Link
            href={bibleHref(prev.osis, prev.chapter)}
            rel="prev"
            className={FOCUS_QUIET}
          >
            <ArrowLeft aria-hidden className="size-4" />
            <span className="sr-only sm:not-sr-only">{label(prev)}</span>
          </Link>
        ) : (
          <span />
        )}
        <PanelToggle />
        {next ? (
          <Link
            href={bibleHref(next.osis, next.chapter)}
            rel="next"
            className={FOCUS_QUIET}
          >
            <span className="sr-only sm:not-sr-only">{label(next)}</span>
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        ) : (
          <span />
        )}
      </div>
    </nav>
  );
}

function TranslationSwitch() {
  return (
    <fieldset className="flex shrink-0 items-center font-sans text-xs">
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
    </fieldset>
  );
}

/**
 * One chapter of the Bible in focus mode: a top bar (leave, the chapter, the
 * BSB/KJV switch, reading settings) and a bottom bar (previous and next
 * chapter, "In this chapter") stay put while the text scrolls. The switch is
 * two radio buttons and CSS (`.passage-switch`), so it works without
 * JavaScript. Every person and place the chapter names is underlined the
 * first time each section names it; the panel lists them all, with the links
 * into the rest of Myrtle.
 */
export default async function Page({
  params,
}: PageProps<"/bible/[book]/[chapter]">) {
  const { book: slug, chapter: ch } = await params;
  const at = resolve(slug, ch);
  if (!at) notFound();
  const [book, chapter] = at;
  const back = `/bible#book-${book.osis.toLowerCase()}`;
  const title = `${book.name} ${chapter}`;
  const id = bookSlug(book);
  // The book's bookmark and its arcs' bookmarks, as the reader shows them.
  let mark: ChapterDoneProps["mark"];
  const arcs: ArcMark[] = [];
  for (const a of journeyAwards()) {
    if (!a.reflect) continue;
    if (a.rule.type === "bible-book" && a.rule.book === id)
      mark = { title: a.title, reflect: a.reflect, art: a.art };
    if (a.rule.type === "bible-arc" && a.rule.book === id)
      arcs.push({
        from: a.rule.from,
        to: a.rule.to,
        title: a.title,
        reflect: a.reflect,
        art: a.art,
      });
  }
  arcs.sort((a, b) => a.from - b.from);
  const quiz = chapterQuiz(id, chapter);
  // Every chapter checked: the bookmark is earned by the questions and the test.
  const all = chapterQuizzes(id);
  const test =
    all.length === book.chapters
      ? all.map((q) => ({
          chapter: q.chapter!,
          quiz: q.id,
          questions: q.questions.map((x) => x.id),
        }))
      : undefined;
  return (
    <ReaderShell
      title={`In ${title}`}
      panel={<ChapterPanel links={chapterLinks(book.osis, chapter)} />}
    >
      <EscapeTo href={back} />
      <FocusBar
        leaveHref={back}
        leaveLabel={`Close ${title}: back to the books of the Bible`}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="truncate type-ui-label text-ink">{title}</p>
          <TranslationSwitch />
        </div>
      </FocusBar>
      <article className="mx-auto w-full max-w-2xl pb-12">
        <header className="pt-8 pb-6">
          <Link
            href={back}
            className="type-ui-label text-ink-muted underline decoration-rule-strong underline-offset-4 hover:text-ink"
          >
            {book.name}
          </Link>
          <h1 className="mt-1 type-headline-l">{title}</h1>
          <p className="mt-2 type-ui-caption text-ink-muted">
            {SPEECH_LEGEND} Tap an underlined name to see who or where it is.
          </p>
        </header>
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
        {quiz && (
          <div className="mt-10 border-t border-rule pt-8">
            <Quiz
              quiz={quizView(quiz)}
              title={`Check ${title}`}
              intro="A few questions on what you've just read. Get them all right to pass the chapter."
              headingId="chapter-check"
            />
          </div>
        )}
        <ChapterDone
          test={test}
          book={id}
          name={book.name}
          chapter={chapter}
          chapters={book.chapters}
          mark={mark}
          arcs={arcs}
        />
      </article>
      <ChapterNav osis={book.osis} chapter={chapter} />
    </ReaderShell>
  );
}
