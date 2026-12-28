import type { Metadata } from "next";
import { EdgeAware } from "@/components/myrtle/edge-aware";
import { breadcrumbs, canonical, describe } from "@/lib/seo";
import { getChapter } from "@/lib/bible/text-core";
import { shareCard } from "@/lib/share";
import { bookArt } from "@/lib/book-art";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import {
  ChapterDone,
  type ArcMark,
  type ChapterDoneProps,
} from "@/components/bible/chapter-done";
import { ChapterMap } from "@/components/bible/chapter-map";
import { chapterEra } from "@/lib/content/name-reach";
import { ChapterPanel } from "@/components/bible/chapter-panel";
import { LastChapterRecorder } from "@/components/bible/last-chapter-recorder";
import { PanelToggle, ReaderShell } from "@/components/bible/reader-shell";
import { ChapterMentions, ChapterText } from "@/components/myrtle/chapter-text";
import { EscapeTo } from "@/components/shell/escape-to";
import { FocusBar } from "@/components/shell/focus-bar";
import { BookButton } from "@/components/progress/book-button";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { speechLegend } from "@/components/myrtle/speech-text";
import {
  BOOK_BY_OSIS,
  BOOKS,
  bookSlug,
  type BookInfo,
} from "@/lib/bible/books";
import { bibleHref, bookFromSlug, neighbours } from "@/lib/bible/bible-href";
import { chapterSpeakers, chapterView } from "@/lib/content/bible-chapter";
import { chapterAudio, chapterVoices } from "@/lib/content/chapter-audio";
import { ReadAlongVoices } from "@/components/bible/read-along-voices";
import { chapterBeds } from "@/lib/content/sound-beds";
import { chapterMedals, chapterScenes } from "@/lib/content/chapter-scenes";
import { ReadingScene } from "@/components/bible/reading-scene";
import { VerseMenu } from "@/components/bible/verse-menu";
import { ReturnBar } from "@/components/path/return-bar";
import { PassageMark } from "@/components/bible/passage-mark";
import { chapterLinks } from "@/lib/content/chapter-links";
import { chapterEchoes } from "@/lib/content/echo-notes";
import { bookReflectionSets } from "@/lib/content/reflection-sets";
import { passageCards } from "@/lib/content/passage-cards";
import type { Translation } from "@/lib/content/schema";
import {
  chapterQuiz,
  chapterQuizzes,
  hardNote,
  journeyAwards,
  journeyCatalog,
  quizView,
} from "@/lib/content/site-content";
import { ERAS } from "@/lib/story";
import { curl } from "@/lib/curly";
import { chapterLead } from "@/lib/content/chapter-lead";
import {
  ChapterAround,
  ChapterInShort,
} from "@/components/bible/chapter-in-short";
import { HardNote } from "@/components/bible/hard-note";
import { ChapterCheck } from "@/components/progress/chapter-check";
import { bookSketchSrc } from "@/components/myrtle/era-sketch";
import { ChapterFinish } from "@/components/bible/chapter-finish";
import { ChapterJump } from "@/components/bible/chapter-jump";
import { chapterWords } from "@/lib/content/bible-chapter";
import { buttonClass } from "@/components/myrtle/button";
import { prerenderPopular } from "@/lib/prerender";
import { PANEL_FLOATING } from "@/lib/ui";
import { cn } from "@/lib/cn";

const TRANSLATIONS: Array<{ id: Translation; credit: string }> = [
  { id: "BSB", credit: "Berean Standard Bible" },
  { id: "KJV", credit: "King James Version" },
];

/** The first chapter of every book is built ahead; the rest on first visit. */
export function generateStaticParams() {
  return prerenderPopular(
    BOOKS.map((b) => ({ book: b.osis.toLowerCase(), chapter: "1" })),
  );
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
  if (!at) return {};
  return {
    title: `${at[0].name} ${at[1]}`,
    description: chapterDescription(at[0], at[1]),
    ...canonical(bibleHref(at[0].osis, at[1])),
    ...shareCard(bookArt(bookSlug(at[0]), "hero")?.image),
  };
}

/**
 * A chapter's own line for search results (tfl-kit-seo): the BSB's section
 * headings, then its opening words, so each of the 1,189 chapters reads
 * differently. "Genesis 1: The Creation, The First Day… “In the beginning…”"
 */
function chapterDescription(book: BookInfo, chapter: number): string {
  const ch = getChapter("BSB", book.osis, chapter);
  const heads = [...new Set((ch.headings ?? []).map((h) => h.text))];
  const first = ch.verses.find((v) => !v.omitted)?.text ?? "";
  const named = `${book.name} ${chapter}${heads.length ? `: ${heads.join(", ")}` : ""}`;
  const lead = describe(/[.?!]$/.test(named) ? named : `${named}.`);
  // the quote gets what room is left, closed even when cut; a verse that
  // runs on into the next ("And the LORD said to Moses,") trails off
  const room = 160 - lead.length - 3;
  const quote = describe(first, room).replace(/[,;:]$/, "…");
  const line = room >= 30 && first ? `${lead} “${quote}”` : lead;
  return line.length >= 50
    ? line
    : `${line} Read and heard in the Berean Standard Bible.`;
}

/**
 * The chapters either side, prefetched whole (Rob, 2026-12-07: switching
 * chapters was slow): a chapter not yet built takes the server most of a
 * second, so it is built while the reader is still on this one.
 */
function ChapterNav({ osis, chapter }: { osis: string; chapter: number }) {
  const { prev, next } = neighbours(osis, chapter);
  const label = (c: { osis: string; chapter: number }) =>
    `${BOOK_BY_OSIS.get(c.osis)!.name} ${c.chapter}`;
  return (
    <nav
      aria-label="Chapters"
      className="sticky bottom-0 z-30 -mx-6 mt-auto border-t border-rule bg-page/95 px-4 py-1.5 backdrop-blur-sm md:-mx-12 md:px-12"
    >
      {/* the text's own width (FocusBar measure), arrows on its edges */}
      <div className="mx-auto flex max-w-(--read-measure) items-center justify-between gap-2 font-read text-read-0">
        {prev ? (
          <Link
            href={bibleHref(prev.osis, prev.chapter)}
            rel="prev"
            prefetch
            className={`-ml-3 ${buttonClass("quiet")}`}
          >
            <ArrowLeft aria-hidden className="size-4" />
            <span className="chapter-nav-label sr-only sm:not-sr-only">
              {label(prev)}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {/* the player, while painted scenes run along the page (ReadAlong) */}
        <div
          id="read-along-dock"
          className="flex min-w-0 flex-1 justify-center empty:hidden"
        />
        <PanelToggle />
        {next ? (
          <Link
            href={bibleHref(next.osis, next.chapter)}
            rel="next"
            prefetch
            className={`-mr-3 ${buttonClass("quiet")}`}
          >
            <span className="chapter-nav-label sr-only sm:not-sr-only">
              {label(next)}
            </span>
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        ) : (
          <span />
        )}
      </div>
    </nav>
  );
}

/**
 * One chapter of the Bible in focus mode: a top bar (leave, the chapter, My
 * Journey, whose menu holds BSB/KJV and reading settings) and a bottom bar (previous and next
 * chapter, "In this chapter") stay put while the text scrolls. Both translations
 * are in the page; the reader's setting shows one (`.tr-pair`, src/lib/translation.ts). Every person and place the chapter names is underlined the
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
  // Guided questions (docs/plans/reflections.md) join the bookmark arc that
  // ends on the same chapter; an arc with no bookmark gets its own card.
  const sets = bookReflectionSets(id, book.osis);
  if (mark && sets.book) mark.guided = sets.book;
  for (const g of sets.arcs) {
    const same = arcs.find((a) => a.to === g.to);
    if (same) same.guided = g.set;
    else
      arcs.push({
        from: g.from,
        to: g.to,
        title: g.set.title,
        reflect: g.set.questions.at(-1)!.text,
        guided: g.set,
        award: false,
      });
  }
  arcs.sort((a, b) => a.from - b.from);
  const quiz = chapterQuiz(id, chapter);
  const after = neighbours(book.osis, chapter).next;
  const next = after && {
    href: bibleHref(after.osis, after.chapter),
    label: `${BOOK_BY_OSIS.get(after.osis)!.name} ${after.chapter}`,
  };
  const links = chapterLinks(book.osis, chapter);
  const eraId = chapterEra(book.osis, chapter);
  const era = ERAS.find((e) => e.id === eraId)?.label;
  // a hard chapter's note: above the text, and the read-along's autoplay
  // waits on it (MVP goal 13)
  const hard = hardNote(book.osis, chapter);
  const {
    beds,
    credits: bedCredits,
    status: bedStatus,
  } = chapterBeds(book.osis, chapter);
  // the book's idea cards that cover this chapter, to collect while reading
  const here = passageCards(id).filter((c) => c.chapters.includes(chapter));
  const cards = here.length
    ? {
        ideas: here,
        catalog: journeyCatalog().books.find((b) => b.id === id),
      }
    : undefined;
  const scope = `${book.osis.toLowerCase()}-${chapter}`;
  const texts = TRANSLATIONS.map((t) => chapterView(t.id, book.osis, chapter));
  const lastVerse = Math.max(
    0,
    ...texts[0].blocks.flatMap((b) =>
      b.type === "verses" ? b.verses.map((v) => v.v) : [],
    ),
  );
  const scenes = chapterScenes(book.osis, chapter, lastVerse);
  // the key names only who speaks here, in either translation
  const speaks = texts.flatMap((x) =>
    x.blocks.flatMap((b) =>
      b.type === "verses"
        ? b.verses.flatMap((v) => v.speech?.map((s) => s.divine) ?? [])
        : [],
    ),
  );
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
    <>
      <script
        {...breadcrumbs([
          ["Bible", "/bible"],
          [title, bibleHref(book.osis, chapter)],
        ])}
      />
      <ReaderShell
        key={title}
        title={`In ${title}`}
        panel={
          <ChapterPanel
            links={links}
            at={{ book: id, osis: book.osis, chapter }}
            cards={cards}
            echoes={chapterEchoes(id, chapter)}
          />
        }
        dock={
          <ChapterMap
            book={id}
            chapter={chapter}
            title={title}
            era={eraId}
            medals={chapterMedals(book.osis, chapter)}
          />
        }
      >
        <EscapeTo href={back} />
        <LastChapterRecorder title={title} />
        {/* the place and its weather, behind the text (reading-scene.tsx) */}
        <ReadingScene runs={scenes} />
        <FocusBar
          measure
          leaveHref={back}
          leaveLabel={`Close ${title}: back to the books of the Bible`}
          corner={<BookButton book={id} />}
        >
          {/* shown once the page title has scrolled away (globals.css) */}
          <p className="chapter-bar-title truncate type-ui-label text-ink">
            {title}
          </p>
        </FocusBar>
        <ReturnBar />
        {/* Line length is the reader's (Reading Settings), counted at the reading size */}
        <article className="relative mx-auto w-full max-w-(--read-measure) pb-12 font-read text-read-0">
          <header className="pt-6 pb-6">
            {/* On a phone the title keeps its own line and the controls wrap
                under it, never squeezing it word by word (Rob, 2026-12-21:
                "make space for the book & chapter titles on mobile") */}
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-3">
              <span className="flex min-w-0 items-center gap-2">
                <h1 className="chapter-title type-headline-l">{title}</h1>
                {/* how to read the page, folded into a small (i) (Rob: "maybe its just a small tooltip?") */}
                <button
                  type="button"
                  popoverTarget="reading-hint"
                  aria-label="How to read this page"
                  className="grid size-8 translate-y-0.75 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <Info aria-hidden className="size-4" />
                </button>
              </span>
              <p
                id="reading-hint"
                popover="auto"
                className={cn(
                  PANEL_FLOATING,
                  "fixed inset-auto m-0 max-w-72 px-3 py-2 type-ui-caption text-ink",
                )}
              >
                {speechLegend(speaks)} Point at what someone says to see who
                says it. Tap an underlined name to see who or where it is.
              </p>
              <EdgeAware ids={["reading-hint"]} />
              <span className="flex items-center gap-2">
                <ChapterJump
                  osis={book.osis}
                  chapter={chapter}
                  name={book.name}
                />
              </span>
            </div>
          </header>
          {hard && <HardNote note={hard} />}
          {quiz?.summary && (
            <ChapterInShort
              kicker={era ? `${title} · ${era}` : title}
              summary={curl(quiz.summary)}
            />
          )}
          <ChapterMentions texts={texts} scope={scope}>
            {TRANSLATIONS.map((t, i) => {
              const { blocks, views } = texts[i];
              const audio = chapterAudio(book.osis, chapter, t.id);
              return (
                <ReadingSurface key={t.id}>
                  <div
                    data-tr={t.id}
                    lang="en"
                    className="read-scripture text-read-0 leading-read"
                  >
                    {audio && (
                      <ReadAlongVoices
                        book={book.osis.toLowerCase()}
                        chapter={chapter}
                        voices={chapterVoices(book.osis, chapter, t.id)}
                        audio={audio}
                        speech={Object.fromEntries(
                          blocks.flatMap((b) =>
                            b.type === "verses"
                              ? b.verses.map((v) => [v.v, v.speech ?? []])
                              : [],
                          ),
                        )}
                        speakers={chapterSpeakers(blocks, book.osis, chapter)}
                        cues={links.cues}
                        beds={beds}
                        bedCredits={bedCredits}
                        bedStatus={bedStatus}
                        scenes={scenes.length > 0}
                        prefix={t.id.toLowerCase()}
                        next={next || undefined}
                        hard={hard}
                      />
                    )}
                    <ChapterText
                      blocks={blocks}
                      views={views}
                      idPrefix={t.id.toLowerCase()}
                      scope={scope}
                    />
                    <p className="mt-6 font-sans text-xs text-ink-muted">
                      {t.credit} ({t.id}). Names from STEPBible.org, CC BY 4.0.
                    </p>
                  </div>
                </ReadingSurface>
              );
            })}
          </ChapterMentions>
          <ChapterFinish
            book={id}
            chapter={chapter}
            title={title}
            words={chapterWords(book.osis, chapter)}
            next={next}
            cards={cards}
            quiz={
              quiz
                ? { id: quiz.id, questions: quiz.questions.map((q) => q.id) }
                : undefined
            }
          />
          <ChapterAround {...chapterLead(id, book.osis, chapter)} />
          <PassageMark />
          <VerseMenu
            book={id}
            chapter={chapter}
            title={title}
            listen={TRANSLATIONS.flatMap((t) =>
              chapterAudio(book.osis, chapter, t.id) ? [t.id] : [],
            )}
          />
          <ChapterDone
            test={test}
            book={id}
            name={book.name}
            chapter={chapter}
            chapters={book.chapters}
            mark={mark}
            arcs={arcs}
            sketch={bookSketchSrc(id)}
          >
            {quiz && (
              <ChapterCheck
                quiz={quizView(quiz)}
                title={title}
                book={id}
                chapter={chapter}
              />
            )}
          </ChapterDone>
        </article>
        <ChapterNav osis={book.osis} chapter={chapter} />
      </ReaderShell>
    </>
  );
}
