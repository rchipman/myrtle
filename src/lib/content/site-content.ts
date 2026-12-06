/**
 * Server-side content access for the reading view: loads and validates content once
 * per request (React `cache`), and applies the draft rule (`isVisible`: drafts show
 * in development only).
 */
import "server-only";
import { cache } from "react";
import { getPortrait } from "@/lib/art";
import type { EntityView } from "@/components/myrtle/entity-chip";
import { isVisible, loadContentOrThrow } from "./load";
import { arcsWithIdeas, canonicalOrder, ideasInReadingOrder } from "./read";
import type { QuizView } from "@/components/progress/quiz";
import { formatRef, isValidRef } from "@/lib/bible/reference";
import type { Catalog } from "@/lib/progress/rules";
import type { Award, Entity, Quiz, Source, Station } from "./schema";

export const getContent = cache(() => loadContentOrThrow());

export function visibleBooks() {
  return canonicalOrder(getContent().books.filter(isVisible));
}

export function visibleBook(id: string) {
  return visibleBooks().find((b) => b.id === id);
}

/** A book's visible ideas in reading order. Empty when the book itself is not visible. */
export function visibleIdeas(bookId: string) {
  const book = visibleBook(bookId);
  if (!book) return [];
  return ideasInReadingOrder(
    book,
    getContent().ideas.filter((i) => i.book === bookId && isVisible(i)),
  );
}

export function visibleArcs(bookId: string) {
  const book = visibleBook(bookId);
  return book ? arcsWithIdeas(book, visibleIdeas(bookId)) : [];
}

export function sourcesById(ids: string[]): Source[] {
  const all = new Map(getContent().sources.map((s) => [s.id, s]));
  return ids.flatMap((id) => all.get(id) ?? []);
}

function toEntityView(e: Entity): EntityView {
  return {
    id: e.id,
    kind: e.kind,
    name: e.name,
    summary: e.summary,
    // only pass a portrait id that exists in the art manifest
    portrait: getPortrait(e.portrait) ? e.portrait : undefined,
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

/* ---------- quizzes and the journey ---------- */

/** Drops the content file path before data goes to the client. */
function unlocate<T extends { file: string }>(item: T): Omit<T, "file"> {
  const rest: Partial<T> = { ...item };
  delete rest.file;
  return rest as Omit<T, "file">;
}

/** Quizzes for a visible book; an idea quiz only when its idea is visible. */
export function visibleQuizzes(bookId: string): Quiz[] {
  if (!visibleBook(bookId)) return [];
  const ideas = new Set(visibleIdeas(bookId).map((i) => i.id));
  return getContent()
    .quizzes.filter(
      (q) =>
        q.book === bookId &&
        isVisible(q) &&
        (q.idea === undefined || ideas.has(q.idea)),
    )
    .map(unlocate);
}

/** The quiz for one key idea, if there is a visible one. */
export function ideaQuiz(bookId: string, ideaId: string): Quiz | undefined {
  return visibleQuizzes(bookId).find((q) => q.idea === ideaId);
}

/** The book's review quiz (the quiz with no idea), if there is a visible one. */
export function bookQuiz(bookId: string): Quiz | undefined {
  return visibleQuizzes(bookId).find((q) => q.idea === undefined);
}

/** Ids of everything the progress rules count: visible books, their ideas and quiz questions. */
export function journeyCatalog(): Catalog {
  return {
    books: visibleBooks().map((b) => ({
      id: b.id,
      title: b.title,
      ideas: visibleIdeas(b.id).map((i) => i.id),
      questions: visibleQuizzes(b.id).flatMap((q) =>
        q.questions.map((x) => ({ quiz: q.id, q: x.id })),
      ),
    })),
  };
}

/** Journey stations in order (drafts show in development only). */
export function journeyStations(): Station[] {
  return getContent().stations.filter(isVisible).map(unlocate);
}

/** Awards (drafts in development only); book awards only for visible books. */
export function journeyAwards(): Award[] {
  const books = new Set(visibleBooks().map((b) => b.id));
  return getContent()
    .awards.filter(
      (a) =>
        isVisible(a) &&
        (a.rule.type !== "book-complete" || books.has(a.rule.book)),
    )
    .map(unlocate);
}

/** A quiz as the client quiz component takes it, with readable references. */
export function quizView(quiz: Quiz): QuizView {
  return {
    id: quiz.id,
    book: quiz.book,
    ...(quiz.idea ? { idea: quiz.idea } : {}),
    questions: quiz.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      choices: q.choices,
      answer: q.answer,
      explanation: q.explanation,
      refLabel: isValidRef(q.ref) ? formatRef(q.ref) : q.ref,
    })),
  };
}
