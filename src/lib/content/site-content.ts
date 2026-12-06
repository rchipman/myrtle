/**
 * Server-side content access for the reading view: loads and validates content once
 * per request (React `cache`), and applies the draft rule (`isVisible`: drafts show
 * in development only).
 */
import "server-only";
import { cache } from "react";
import { getPortrait } from "@/lib/art";
import type { EntityView } from "@/components/myrtle/entity-chip";
import type { ThenNowView } from "@/components/myrtle/then-now-chip";
import type { DidYouKnowView } from "@/components/home/did-you-know-card";
import { formatRef } from "@/lib/bible/reference";
import { describeModern, entryCertainty } from "@/lib/then-now";
import { isVisible, loadContentOrThrow } from "./load";
import { arcsWithIdeas, canonicalOrder, ideasInReadingOrder } from "./read";
import type { DidYouKnow, Entity, Source } from "./schema";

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

/** Then & Now entries that may be shown (drafts in development only). */
export function visibleReference() {
  return getContent().reference.filter(isVisible);
}

export function visibleReferenceEntry(id: string) {
  return visibleReference().find((t) => t.id === id);
}

/** What a Then & Now chip shows, keyed by entry id. */
export function thenNowViews(): Map<string, ThenNowView> {
  return new Map(
    visibleReference().map((t) => [
      t.id,
      {
        id: t.id,
        kind: t.kind,
        summary: t.summary,
        certainty: entryCertainty(t),
        modern: t.modern ? describeModern(t.modern) : undefined,
      },
    ]),
  );
}

/** Did-you-know cards that may be shown (drafts in development only). */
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
  };
}
