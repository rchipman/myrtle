/**
 * Server-side content access for the reading view: loads and validates content once
 * per request (React `cache`), and applies the draft rule (`isVisible`: drafts show while
 * SHOW_DRAFTS is on).
 */
import { curl } from "@/lib/curly";
import { markOfSheet } from "@/lib/marks";
import { sheetTypeOf } from "@/lib/one-sheet";
import { hoverFacts } from "./one-sheet-view";
import { termSheetType } from "../one-sheet";
import type { EraId } from "@/lib/story";
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { swapPart } from "@/components/myrtle/art-swap";
import { cache } from "react";
import { getPortrait } from "@/lib/art";
import { ideaCardArt } from "@/lib/card-art";
import { buildCardFace, type CardFaceView } from "@/lib/card-faces";
import type { EntityView } from "@/components/myrtle/entity-chip";
import type { MentionView } from "@/components/myrtle/mention-chip";
import type { ThenNowView } from "@/components/myrtle/then-now-chip";
import type { DidYouKnowView } from "@/components/home/did-you-know-card";
import { formatRef, isValidRef, parseRef } from "@/lib/bible/reference";
import { nameChapters, nameIsShared, nameLinks } from "@/lib/bible/names";
import { BOOK_BY_OSIS, bookSlug } from "@/lib/bible/books";
import { verseLink } from "@/lib/bible/verse-link";
import type { VerseView } from "@/components/home/did-you-know-card";
import { siteTarget } from "./targets";
import { quoteAlternate, quoteSegments } from "@/lib/bible/text-core";
import { textNoteFor } from "@/lib/bible/text-notes";
import { describeModern, entryCertainty, type Mention } from "@/lib/then-now";
import { isVisible, loadContentOrThrow, readContentSnapshot } from "./load";
import { arcsWithIdeas, canonicalOrder, ideasInReadingOrder } from "./read";
import type { QuizView } from "@/components/progress/quiz";
import { visibleSessions } from "@/lib/progress/path";
import type { Catalog } from "@/lib/progress/rules";
import type {
  Award,
  BeyondIdea,
  DeepDive,
  DidYouKnow,
  Entity,
  Quiz,
  Quote,
  Source,
  Station,
} from "./schema";
import { isWorkQuote } from "./schema";

/**
 * The content, read and checked once per process in a production build or
 * server (the audit, 2026-12-09: React's cache lasts one render, so each of the
 * ~2,900 pages re-read and re-parsed all of it). React's cache does nothing
 * outside a render, so a route handler (/api/journey) re-parsed it on every
 * call, dozens of times; in dev one read is kept for a few seconds instead, so
 * edits still show up on reload.
 */
let loaded: ReturnType<typeof withClips> | undefined;
const DEV_KEEP_MS = 5000;
export const getContent = cache(() => {
  if (process.env.NODE_ENV === "production")
    return (loaded ??= withClips(
      readContentSnapshot() ?? loadContentOrThrow(),
    ));
  if (!loaded) {
    loaded = withClips(loadContentOrThrow());
    // a timer, not Date.now(), which Cache Components flags in a prerender
    setTimeout(() => (loaded = undefined), DEV_KEEP_MS).unref?.();
  }
  return loaded;
});

/**
 * Work that depends only on the content, done once per content load and then
 * shared (fast pages, step 2, 2026-12-13: one chapter page rebuilt the book
 * list hundreds of times, about 0.7 s of its first visit). Keyed on the loaded
 * content, so dev's five-second reload drops it too. Lists come back frozen:
 * copy before sorting or changing one.
 */
const derived = new WeakMap<object, Map<string, unknown>>();
export function once<R>(key: string, make: () => R): R {
  const content = getContent();
  let made = derived.get(content);
  if (!made) derived.set(content, (made = new Map()));
  if (made.has(key)) return made.get(key) as R;
  const value = make();
  made.set(key, value);
  return value;
}

/** Freezes a shared list so a caller can't change it for every other page. */
export function frozen<T>(xs: T[]): T[] {
  return Object.freeze(xs) as T[];
}

/**
 * Names the narrator says (Rob, 2026-12-08: "slice out pronunciations from
 * the narration"): each person and place with a clip in data/names/clips.json
 * gets it on its `say`, so every speaker button plays his voice and falls
 * back to the browser's only where he never says the name.
 */
function withClips(c: ReturnType<typeof loadContentOrThrow>) {
  type Clip = NonNullable<NonNullable<Entity["say"]>["heard"]>;
  const read = (name: string) => {
    const file = join(process.cwd(), "data/names", name);
    return existsSync(file)
      ? (JSON.parse(readFileSync(file, "utf8")) as Record<string, Clip>)
      : {};
  };
  // the narrator where he says the name; else the Whole Story voice's own take
  const clips = { ...read("voiced.json"), ...read("clips.json") };
  return {
    ...c,
    entities: c.entities.map((e) =>
      e.say && clips[e.id] && (e.kind === "person" || e.kind === "place")
        ? { ...e, say: { ...e.say, heard: clips[e.id] } }
        : e,
    ),
  };
}

/**
 * The note above a hard chapter (content/hard-chapters.json), when it has a
 * visible one: what happens and why the Bible tells it.
 */
export function hardNote(osis: string, chapter: number): string | undefined {
  return visibleHardChapters().find(
    (h) => h.book === osis && h.chapter === chapter,
  )?.note;
}

/** Every visible hard-chapter note, in the file's (canonical) order. */
export function visibleHardChapters() {
  return (getContent().hardChapters?.list ?? [])
    .filter(isVisible)
    .flatMap((h) => {
      const start = parseRef(h.ref)?.ranges[0]?.start;
      return start ? [{ ...h, book: start.book, chapter: start.chapter }] : [];
    });
}

/** The short page on why the Bible tells hard stories, when visible. */
export function hardStoriesPage() {
  const page = getContent().hardChapters?.page;
  return page && isVisible(page) ? page : undefined;
}

export function visibleBooks() {
  return once("visibleBooks", () =>
    frozen(canonicalOrder(getContent().books.filter(isVisible))),
  );
}

export function visibleBook(id: string) {
  return visibleBooks().find((b) => b.id === id);
}

/** A book's visible ideas in reading order. Empty when the book itself is not visible. */
export function visibleIdeas(bookId: string) {
  return once(`visibleIdeas:${bookId}`, () => {
    const book = visibleBook(bookId);
    if (!book) return frozen([]);
    return frozen(
      ideasInReadingOrder(
        book,
        getContent().ideas.filter((i) => i.book === bookId && isVisible(i)),
      ),
    );
  });
}

/**
 * Every visible book with its visible ideas in reading order, from one read of
 * the content: for loops over all books, where visibleIdeas per book would
 * reload it each time outside a request (React `cache` only holds within one).
 */
export function visibleIdeasByBook() {
  const content = getContent();
  return canonicalOrder(content.books.filter(isVisible)).map((book) => ({
    book,
    ideas: ideasInReadingOrder(
      book,
      content.ideas.filter((i) => i.book === book.id && isVisible(i)),
    ),
  }));
}

export function visibleArcs(bookId: string) {
  const book = visibleBook(bookId);
  return book ? arcsWithIdeas(book, visibleIdeas(bookId)) : [];
}

export function sourcesById(ids: string[]): Source[] {
  const all = new Map(getContent().sources.map((s) => [s.id, s]));
  return ids.flatMap((id) => all.get(id) ?? []);
}

/** `era`: the chapter being read, which picks the card's "Then" line. */
export function toEntityView(e: Entity, era?: EraId): EntityView {
  const facts = hoverFacts(e, era);
  return {
    id: e.id,
    kind: e.kind,
    name: e.name,
    summary: e.summary,
    say: e.say,
    original: e.original,
    // only pass a portrait id that exists in the art manifest
    portrait: getPortrait(e.portrait) ? e.portrait : undefined,
    dive: diveFor(e.kind, e.id)?.id,
    ...(facts.length > 0 && { facts }),
    mark: markOfSheet(sheetTypeOf(e)),
  };
}

/** Entities tagged on an item: people, places, objects, themes, each in tag order. Unknown ids are skipped. */
export function taggedEntities(tags: {
  people: string[];
  places: string[];
  objects: string[];
  themes: string[];
}): EntityView[] {
  const entities = getContent().entities;
  const pick = (kind: Entity["kind"], ids: string[]) =>
    ids.flatMap((id) => {
      const e = entities.find((x) => x.kind === kind && x.id === id);
      return e ? [toEntityView(e)] : [];
    });
  return [
    ...pick("person", tags.people),
    ...pick("place", tags.places),
    ...pick("object", tags.objects),
    ...pick("theme", tags.themes),
  ];
}

/** Then & Now entries that may be shown (drafts while SHOW_DRAFTS is on). */
export function visibleReference() {
  return getContent().reference.filter(isVisible);
}

export function visibleReferenceEntry(id: string) {
  return visibleReference().find((t) => t.id === id);
}

/** What a Then & Now chip shows, keyed by entry id. */
export function thenNowViews(): Map<string, ThenNowView> {
  return new Map(
    visibleReference().map((t) => {
      // a term with a full sheet lifts its hover facts too (full-sheets)
      const facts = t.sheet ? hoverFacts(t, undefined, termSheetType(t)) : [];
      return [
        t.id,
        {
          id: t.id,
          kind: t.kind,
          summary: t.summary,
          certainty: entryCertainty(t),
          modern: t.modern ? describeModern(t.modern) : undefined,
          ...(facts.length > 0 && { facts }),
        },
      ];
    }),
  );
}

/**
 * The people, places, objects and concepts an idea is tagged with, as
 * mentions to mark in its prose and the cards they open. A concept is also
 * found in lower case mid-sentence ("Creation" → "creation").
 */
export function ideaMentions(tags: {
  people: string[];
  places: string[];
  objects: string[];
  themes: string[];
}): { mentions: Mention[]; views: Map<string, MentionView> } {
  const all = getContent().entities.filter(isVisible);
  const mentions: Mention[] = [];
  const views = new Map<string, MentionView>();
  for (const v of taggedEntities(tags)) {
    const e = all.find((x) => x.kind === v.kind && x.id === v.id);
    if (!e) continue;
    const key = `${e.kind}-${e.id}`; // the glossary's anchor (glossaryKey)
    const names = [e.name, ...e.aliases];
    const forms =
      e.kind === "theme"
        ? [
            ...names,
            ...names.map((n) => n.charAt(0).toLowerCase() + n.slice(1)),
          ]
        : names;
    mentions.push({ key, forms: [...new Set(forms)] });
    views.set(key, { ...v, key });
  }
  return { mentions, views };
}

/**
 * The other names that would point a reader to the wrong entry when found in
 * plain prose (Rob's era doors, 2026-12-08: "Saul" opened Paul, "Babylon"
 * opened Babel): another entry's own name, an other name two entries share
 * ("John"), a name two entries both go by ("Zechariah"), and names that in
 * prose nearly always mean something else: "Israel" and "Judah" the people,
 * not Jacob or his son, and "Levi" the tribe, not Matthew. Tagged entries
 * keep every name; this is for names found by reading.
 */
const NOT_FOUND_BY_READING = new Set(["Israel", "Judah", "Levi"]);

/** The chapters a page's passages cover ("Exod.17"); a bare book ("Hag") is every chapter. */
function chaptersOf(passages: string[]): Set<string> {
  const out = new Set<string>();
  for (const p of passages)
    for (const r of parseRef(p)?.ranges ?? []) {
      if (r.start.book !== r.end.book) {
        out.add(`${r.start.book}.${r.start.chapter}`);
        out.add(`${r.end.book}.${r.end.chapter}`);
        continue;
      }
      for (let c = r.start.chapter; c <= r.end.chapter; c++)
        out.add(`${r.start.book}.${c}`);
    }
  return out;
}

/**
 * A name someone else of note also goes by ("Joseph", "Joshua") marks its
 * entry only where the page's own passages name that person; with no
 * passages to go by it stays plain, since a wrong card is worse than none.
 */
function namedHere(x: Entity, form: string, chapters?: Set<string>) {
  const id = nameLinks()[x.id];
  if (!id || !nameIsShared(form, id)) return true;
  if (!chapters?.size) return false;
  for (const c of nameChapters(id)) if (chapters.has(c)) return true;
  return false;
}

function ownForms(entities: Entity[], chapters?: Set<string>) {
  const names = new Set<string>();
  const shared = new Set<string>();
  for (const x of entities) (names.has(x.name) ? shared : names).add(x.name);
  const count = new Map<string, number>();
  for (const x of entities)
    for (const a of new Set(x.aliases)) count.set(a, (count.get(a) ?? 0) + 1);
  return (x: Entity) =>
    [
      ...(shared.has(x.name) || NOT_FOUND_BY_READING.has(x.name)
        ? []
        : [x.name]),
      ...x.aliases.filter(
        (a) =>
          a !== x.name &&
          /^\p{Lu}/u.test(a) && // a proper noun: not "the man" (Adam) or "the rock" (Sela)
          !names.has(a) &&
          count.get(a) === 1 &&
          !NOT_FOUND_BY_READING.has(a),
      ),
    ].filter((f) => namedHere(x, f, chapters));
}

/**
 * The names to mark in an entry's one sheet (Rob, 2026-12-08: "highlight
 * other glossary terms in these one sheets"): what it is tagged with, and any
 * person, place or object in the glossary whose name (or other name) the
 * prose says, written as a proper noun. Never the entry itself.
 */
export function sheetMentions(
  e: Entity,
  paragraphs: string[],
): { mentions: Mention[]; views: Map<string, MentionView> } {
  return textMentions(paragraphs, e.tags, `${e.kind}-${e.id}`, e.tags.passages);
}

/**
 * The glossary names any run of prose says (Rob, 2026-12-08: glossary terms
 * marked "everywhere maybe, as a rule"): every person, place or object whose
 * name (or other name) appears as a proper noun, plus any tags given. `self`
 * is an entry never to mark, its own page; `passages` are what the page is
 * about, so a name two people share marks the one named there.
 */
export function textMentions(
  paragraphs: string[],
  tags: Partial<Entity["tags"]> = {},
  self?: string,
  passages: string[] = [],
): { mentions: Mention[]; views: Map<string, MentionView> } {
  const text = paragraphs.join("\n");
  const visible = getContent().entities.filter(isVisible);
  const own = ownForms(visible, chaptersOf(passages));
  const named = (x: Entity) =>
    own(x).some(
      (n) =>
        n.length >= 3 &&
        new RegExp(
          `(?<![\\p{L}\\p{N}-])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`,
          "u",
        ).test(text),
    );
  const said = (kind: Entity["kind"]) =>
    visible
      .filter((x) => x.kind === kind && `${x.kind}-${x.id}` !== self)
      .filter(named)
      .map((x) => x.id);
  const out = ideaMentions({
    people: [...new Set([...(tags.people ?? []), ...said("person")])],
    places: [...new Set([...(tags.places ?? []), ...said("place")])],
    objects: [...new Set([...(tags.objects ?? []), ...said("object")])],
    themes: tags.themes ?? [],
  });
  if (self) out.views.delete(self);
  // a name found in the prose marks only the entry it belongs to
  const forms = new Map(visible.map((x) => [`${x.kind}-${x.id}`, own(x)]));
  const tagged = new Set([
    ...(tags.people ?? []),
    ...(tags.places ?? []),
    ...(tags.objects ?? []),
  ]);
  return {
    mentions: out.mentions
      .filter((m) => m.key !== self)
      .map((m) => {
        const keep = forms.get(m.key);
        const id = m.key.slice(m.key.indexOf("-") + 1);
        return keep && !tagged.has(id)
          ? {
              ...m,
              forms: m.forms.filter((f) =>
                keep.some(
                  (k) => f === k || f.toLowerCase() === k.toLowerCase(),
                ),
              ),
            }
          : m;
      }),
    views: out.views,
  };
}

/** Did-you-know cards that may be shown (drafts while SHOW_DRAFTS is on). */
export function visibleFacts() {
  return getContent().facts.filter(isVisible);
}

/** What a Did-you-know card shows, with its Reference link when the entry is visible. */
export function factView(f: DidYouKnow): DidYouKnowView {
  const entry = f.reference ? visibleReferenceEntry(f.reference) : undefined;
  return {
    id: f.id,
    title: f.title,
    text: f.claim.text,
    certainty: f.claim.certainty,
    refs: f.claim.refs.map(formatRef),
    reference: entry && { href: `/reference/${entry.id}`, term: entry.term },
    image: {
      src: f.image.src,
      alt: f.image.alt,
      title: f.image.title,
      credit: f.image.credit,
      sourceUrl: f.image.sourceUrl,
      focus: f.image.focus,
      ...swapPart(f.image),
    },
    // The validator makes sure the page exists.
    from: siteTarget(f.from, getContent()) ?? { href: f.from, label: f.title },
    books: factBooks(f),
  };
}

/** The books of the Bible a fact is about, as slugs ("ruth"), from its passages and refs. */
function factBooks(f: DidYouKnow): string[] {
  const books = new Set<string>();
  for (const r of [...(f.tags.passages ?? []), ...f.claim.refs]) {
    for (const range of parseRef(r)?.ranges ?? []) {
      const b = BOOK_BY_OSIS.get(range.start.book);
      if (b) books.add(bookSlug(b));
    }
  }
  return [...books];
}

/** The Did you know card's verses, for readers who have not started anything. */
export function verseViews(): VerseView[] {
  return (getContent().verses?.list ?? []).flatMap((v) => {
    const to = verseLink(v.ref);
    const ch = parseRef(v.ref)?.ranges[0]?.start.chapter;
    return to && ch
      ? [
          {
            ref: formatRef(v.ref),
            text: v.text,
            href: to.href,
            chapter: `${to.book} ${ch}`,
          },
        ]
      : [];
  });
}

/* ---------- quizzes and the journey ---------- */

/** Drops the content file path before data goes to the client. */
function unlocate<T extends { file: string }>(item: T): Omit<T, "file"> {
  const rest: Partial<T> = { ...item };
  delete rest.file;
  return rest as Omit<T, "file">;
}

/**
 * Quizzes for a visible book's key ideas and its review quiz; an idea quiz
 * only when its idea is visible. Chapter quizzes are kept apart
 * (chapterQuizzes): they belong to the Bible text, not the key ideas, so
 * they don't count towards a book's key-idea award.
 */
export function visibleQuizzes(bookId: string): Quiz[] {
  return once(`visibleQuizzes:${bookId}`, () => {
    if (!visibleBook(bookId)) return frozen([]);
    const ideas = new Set(visibleIdeas(bookId).map((i) => i.id));
    return frozen(
      getContent()
        .quizzes.filter(
          (q) =>
            q.book === bookId &&
            q.chapter === undefined &&
            isVisible(q) &&
            (q.idea === undefined || ideas.has(q.idea)),
        )
        .map(unlocate),
    );
  });
}

/** The quiz id for one chapter of a book. */
export const chapterQuizId = (book: string, chapter: number) =>
  `${book}-chapter-${chapter}`;

/** A book's visible chapter quizzes, in chapter order. */
export function chapterQuizzes(bookId: string): Quiz[] {
  return once(`chapterQuizzes:${bookId}`, () =>
    frozen(
      getContent()
        .quizzes.filter(
          (q) => q.book === bookId && q.chapter !== undefined && isVisible(q),
        )
        .sort((a, b) => a.chapter! - b.chapter!)
        .map(unlocate),
    ),
  );
}

/** The quiz on one chapter, if there is a visible one. */
export function chapterQuiz(bookId: string, chapter: number): Quiz | undefined {
  return chapterQuizzes(bookId).find((q) => q.chapter === chapter);
}

/** The quiz for one key idea, if there is a visible one. */
export function ideaQuiz(bookId: string, ideaId: string): Quiz | undefined {
  return visibleQuizzes(bookId).find((q) => q.idea === ideaId);
}

/** The book's review quiz (the quiz with no idea), if there is a visible one. */
export function bookQuiz(bookId: string): Quiz | undefined {
  return visibleQuizzes(bookId).find((q) => q.idea === undefined);
}

/** Deep dives that may be shown (drafts while SHOW_DRAFTS is on), A–Z by subject. */
export function visibleDives(): DeepDive[] {
  return once("visibleDives", () =>
    frozen(
      getContent()
        .deepDives.filter(isVisible)
        .map(unlocate)
        .sort((a, b) => a.id.localeCompare(b.id)),
    ),
  );
}

export function visibleDive(id: string): DeepDive | undefined {
  return visibleDives().find((d) => d.id === id);
}

/** The deep dive about an entity, if there is one to show. */
export function diveFor(kind: string, id: string): DeepDive | undefined {
  return visibleDives().find((d) => d.entity === `${kind}:${id}`);
}

/** The quiz id a deep dive's answers are recorded under (one per dive). */
export const diveQuizId = (dive: string) => `deep-dive-${dive}`;

/**
 * Each visible book's era, by its id and its lowercase OSIS (the Bible
 * pages' slug), so an award can wear the sketch of the era it was earned in.
 */
export function journeyBookEras(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const b of visibleBooks()) {
    out[b.id] = b.storyPlace;
    out[b.osis.toLowerCase()] = b.storyPlace;
  }
  return out;
}

/** Ids of everything the progress rules count: visible books, their ideas and quiz questions. */
export function journeyCatalog(): Catalog {
  return once("journeyCatalog", makeJourneyCatalog);
}

/** Each sitting of a dive with the ids of its questions, in order. */
export function sittingQuestions(dive: DeepDive) {
  return (dive.sittings ?? []).map((s) => ({
    id: s.id,
    questions: dive.sections
      .filter((x) => s.sections.includes(x.id))
      .flatMap((x) => x.questions.map((q) => q.id)),
  }));
}

function makeJourneyCatalog(): Catalog {
  const dives = visibleDives().map((d) => ({
    id: d.id,
    quiz: diveQuizId(d.id),
    questions: d.sections.flatMap((s) => s.questions.map((q) => q.id)),
    // only a dive that earns a weaving (dive-weaving.ts)
    ...(d.sittings?.length && d.dye ? { sittings: sittingQuestions(d) } : {}),
  }));
  const books = visibleBooks().map((b) => ({
    id: b.id,
    title: b.title,
    ideas: visibleIdeas(b.id).map((i) => i.id),
    questions: visibleQuizzes(b.id).flatMap((q) =>
      q.questions.map((x) => ({ quiz: q.id, q: x.id })),
    ),
    chapters: chapterQuizzes(b.id).map((q) => ({
      chapter: q.chapter!,
      quiz: q.id,
      questions: q.questions.map((x) => x.id),
    })),
    cards: visibleIdeas(b.id).flatMap((i) => {
      const quiz = ideaQuiz(b.id, i.id);
      return i.card && quiz
        ? [
            {
              idea: i.id,
              quiz: quiz.id,
              questions: quiz.questions.map((x) => x.id),
            },
          ]
        : [];
    }),
  }));
  // Beyond's eras: their ideas count for Path steps and their cards collect
  // like a book's, but they are not books (no bookmarks, no book progress).
  const eras = visibleEras().map((era) => {
    const mine = visibleBeyondIdeas().filter((x) => x.era.id === era.id);
    return {
      id: era.id,
      title: era.title,
      ideas: mine.map((x) => x.idea.id),
      questions: mine.flatMap((x) =>
        (beyondQuiz(x.idea.id)?.questions ?? []).map((q) => ({
          quiz: beyondQuiz(x.idea.id)!.id,
          q: q.id,
        })),
      ),
      cards: mine.flatMap(({ idea }) => {
        const quiz = beyondQuiz(idea.id);
        return idea.card && quiz
          ? [
              {
                idea: idea.id,
                quiz: quiz.id,
                questions: quiz.questions.map((x) => x.id),
              },
            ]
          : [];
      }),
    };
  });
  // Paths, for their awards: the same sessions visiblePath shows (visible
  // ideas only; a session left with none drops out).
  const ideas = new Set([...books, ...eras].flatMap((b) => b.ideas));
  const cards = new Set(
    [...books, ...eras].flatMap((b) => b.cards.map((c) => c.idea)),
  );
  const paths = getContent()
    .paths.filter(isVisible)
    .map((p) => ({
      id: p.id,
      sessions: visibleSessions(p, isVisible).flatMap((s) => {
        const here = s.ideas.filter((id) => ideas.has(id));
        return here.length
          ? [
              {
                id: s.id,
                ideas: here,
                cards: here.filter((id) => cards.has(id)),
              },
            ]
          : [];
      }),
    }));
  return { dives, books, eras, paths };
}

/** Journey stations in order (drafts show while SHOW_DRAFTS is on). */
export function journeyStations(): Station[] {
  return getContent().stations.filter(isVisible).map(unlocate).map(withAlt);
}

/**
 * Awards (drafts while SHOW_DRAFTS is on). Every book of the Bible has its
 * bookmarks; book, deep dive and path awards show only when those do.
 */
export function journeyAwards(): Award[] {
  return once("journeyAwards", () => frozen(makeJourneyAwards()));
}

function makeJourneyAwards(): Award[] {
  const books = new Set(visibleBooks().map((b) => b.id));
  const dives = new Set(visibleDives().map((d) => d.id));
  const paths = new Set(
    journeyCatalog()
      .paths?.filter((p) => p.sessions.length)
      .map((p) => p.id),
  );
  return getContent()
    .awards.filter(
      (a) =>
        isVisible(a) &&
        (a.rule.type !== "book-complete" || books.has(a.rule.book)) &&
        (a.rule.type !== "deep-dive-complete" || dives.has(a.rule.dive)) &&
        (a.rule.type !== "path-complete" || paths.has(a.rule.path)),
    )
    .map(unlocate)
    .map(withAlt);
}

/**
 * Attaches a whole-verse quote's other translation (quoteAlternate) for the
 * client views, so it follows the reader's BSB/KJV setting.
 */
function withAlt<T extends { quote?: Quote }>(x: T): T {
  if (!x.quote) return x;
  return {
    ...x,
    quote: Object.assign(withNote(x.quote, quoteAlternate(x.quote)), x.quote),
  };
}

/** The quote's "Did you know?" note and its other translation's, if any. */
function withNote(q: Quote, alt: ReturnType<typeof quoteAlternate>) {
  const note = textNoteFor(q.translation, q.ref);
  const altNote = alt && textNoteFor(alt.translation, q.ref);
  return {
    ...(note && { note }),
    alt: alt && { ...alt, ...(altNote && { note: altNote }) },
  };
}

/** A quiz as the client quiz component takes it, with readable references. */
/**
 * A quiz as the Path and the cards use it: a book's idea quiz, or a Beyond
 * idea's (whose `book` is its era, and whose questions may name no passage).
 */
export type IdeaQuiz = Omit<Quiz, "questions" | "chapter"> & {
  questions: Array<Omit<Quiz["questions"][number], "ref"> & { ref?: string }>;
};

export function quizView(quiz: IdeaQuiz): QuizView {
  return {
    id: quiz.id,
    book: quiz.book,
    ...(quiz.idea ? { idea: quiz.idea } : {}),
    questions: quiz.questions.map((q) => ({
      id: q.id,
      prompt: curl(q.prompt),
      choices: q.choices.map(curl),
      answer: q.answer,
      explanation: curl(q.explanation),
      refLabel: !q.ref ? "" : isValidRef(q.ref) ? formatRef(q.ref) : q.ref,
      ...(q.page ? { page: q.page } : {}),
    })),
  };
}

/**
 * Collectible card faces for every visible idea that has a `card` and an idea
 * quiz, in canonical book and reading order (the same cards journeyCatalog
 * counts).
 */
export function cardFaces(): CardFaceView[] {
  return once("cardFaces", () => frozen(cardEntries().map(entryFace)));
}

/**
 * Each card's quiz and question ids by idea, without building the faces: the
 * Path's progress needs only these, on every page (fast pages, 2026-12-14).
 */
export function cardQuizzes(): ReadonlyMap<
  string,
  { quiz: string; questions: string[] }
> {
  return once(
    "cardQuizzes",
    () =>
      new Map(
        cardEntries().map((e) => [
          e.idea.id,
          { quiz: e.quiz.id, questions: e.quiz.questions.map((q) => q.id) },
        ]),
      ),
  );
}

/**
 * The ideas that make a card, in card order, with what a face is built from.
 * A card needs a `card`, a quiz with questions and, in Beyond, a Bible verse
 * and a Path step to link to (Beyond ideas have no page of their own yet).
 */
type CardEntry =
  | {
      kind: "book";
      book: ReturnType<typeof visibleBooks>[number];
      idea: ReturnType<typeof visibleIdeas>[number];
      quiz: IdeaQuiz;
    }
  | {
      kind: "beyond";
      era: { id: string; title: string };
      idea: BeyondIdea;
      quiz: IdeaQuiz;
      quote: Quote;
      step: string;
    };

function cardEntries(): CardEntry[] {
  return once("cardEntries", () => {
    const books = visibleBooks().flatMap((book) =>
      visibleIdeas(book.id).flatMap((idea): CardEntry[] => {
        const quiz = ideaQuiz(book.id, idea.id);
        return idea.card && quiz && quiz.questions.length > 0
          ? [{ kind: "book", book, idea, quiz }]
          : [];
      }),
    );
    const steps = new Map<string, string>();
    for (const p of getContent().paths.filter(isVisible))
      for (const s of visibleSessions(p, isVisible))
        for (const id of s.ideas) if (!steps.has(id)) steps.set(id, s.id);
    const beyond = visibleBeyondIdeas().flatMap(
      ({ era, idea }): CardEntry[] => {
        const quiz = beyondQuiz(idea.id);
        const quote = idea.card && idea.quotes[idea.card.quote];
        const step = steps.get(idea.id);
        // A card's verse must be a Bible verse; and with no step, nowhere to go.
        if (!quote || isWorkQuote(quote) || !step) return [];
        if (!quiz || quiz.questions.length === 0) return [];
        return [{ kind: "beyond", era, idea, quiz, quote, step }];
      },
    );
    return frozen([...books, ...beyond]);
  });
}

/**
 * A card's face. Art: tile 1 of the idea's sheet, else the medallion of the
 * first tagged person or place with an approved portrait.
 */
function entryFace(e: CardEntry): CardFaceView {
  if (e.kind === "book") {
    const { book, idea, quiz } = e;
    return buildCardFace({
      book,
      idea,
      quiz: quizView(quiz),
      speech: quoteSegments,
      art: ideaCardArt(
        book.id,
        idea.id,
        taggedEntities(idea.tags),
        idea.card!.portrait,
        idea.verses?.[0],
      ),
    })!;
  }
  const { era, idea, quiz, quote, step } = e;
  const face = buildCardFace({
    book: { id: era.id, title: era.title, arcs: [] },
    idea: {
      ...idea,
      arc: "",
      quotes: [quote],
      card: { ...idea.card!, quote: 0 },
    },
    quiz: quizView(quiz),
    speech: quoteSegments,
    art: ideaCardArt(
      era.id,
      idea.id,
      taggedEntities(idea.tags),
      idea.card?.portrait,
    ),
  })!;
  return { ...face, href: `/path/${step}` };
}

/** Card titles by idea id, for the celebrations. */
export function cardTitles(): Record<string, string> {
  return Object.fromEntries(cardFaces().map((f) => [f.idea, f.title]));
}

// ---------- Beyond ----------

/** Beyond eras that may be shown, earliest first. */
export function visibleEras() {
  return getContent().eras.filter(isVisible).map(unlocate);
}

/** Visible Beyond ideas with their era, era by era, then in `order`. */
export function visibleBeyondIdeas(): Array<{
  era: ReturnType<typeof visibleEras>[number];
  idea: BeyondIdea;
}> {
  const ideas = getContent().beyondIdeas.filter(isVisible);
  return visibleEras().flatMap((era) =>
    ideas
      .filter((k) => k.era === era.id)
      .sort((a, b) => a.order - b.order)
      .map((k) => ({ era, idea: unlocate(k) })),
  );
}

/** A Beyond idea's visible quiz, shaped like a book's (its era as `book`). */
export function beyondQuiz(ideaId: string): IdeaQuiz | undefined {
  const q = getContent().beyondQuizzes.find(
    (x) => x.idea === ideaId && isVisible(x),
  );
  if (!q) return undefined;
  return {
    id: q.id,
    book: q.era,
    idea: q.idea,
    questions: q.questions,
    status: q.status,
  };
}

/** The quiz for an idea wherever it lives: a book, or an era in Beyond. */
export function quizForIdea(k: {
  id: string;
  book: string;
  home?: "book" | "beyond";
}): IdeaQuiz | undefined {
  return k.home === "beyond" ? beyondQuiz(k.id) : ideaQuiz(k.book, k.id);
}

/** How the book has been read through the ages, when it is written and shown. */
export function bookReception(bookId: string) {
  const content = getContent();
  const r = content.receptions.find((x) => x.book === bookId);
  if (!r || !isVisible(r)) return undefined;
  const entities = new Map(content.entities.map((e) => [e.id, e]));
  return {
    ...r,
    entries: r.entries.map((e) => {
      const ent = e.entity ? entities.get(e.entity) : undefined;
      return {
        ...e,
        glossary: ent && isVisible(ent) ? `${ent.kind}-${ent.id}` : undefined,
      };
    }),
    sources: sourcesById([
      ...new Set(
        r.entries.flatMap((e) => [
          ...e.sources,
          ...(e.quote ? [e.quote.source] : []),
        ]),
      ),
    ]),
  };
}
