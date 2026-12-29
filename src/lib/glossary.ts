/**
 * The glossary: every person, place, object and concept in the content graph,
 * and every Then & Now term (measures, money, time, roles, customs), as one
 * A–Z list. Each entry knows the ideas that tag it, so a reader can go from a
 * word to where it is read. Server only; the page passes it to the browser.
 */
import { ideaHref } from "@/lib/idea-href";
import "server-only";
import { getPortrait, standIn, termStandInKind } from "@/lib/art";
import { isVisible } from "@/lib/content/load";
import type { OriginalName, Say, ThenNow } from "@/lib/content/schema";
import {
  diveFor,
  getContent,
  visibleBooks,
  visibleIdeas,
  visibleReference,
} from "@/lib/content/site-content";
import { letterOf } from "@/lib/glossary-letters";
import { THEN_NOW_KIND_LABEL } from "@/lib/then-now";

/** The filter groups, in the order the page offers them. */
export const GLOSSARY_GROUPS = [
  "People",
  "Places",
  "Objects",
  "Concepts",
  "Measures, money and time",
  "Roles and customs",
  "Words",
] as const;
export type GlossaryGroup = (typeof GLOSSARY_GROUPS)[number];

export type GlossaryEntry = {
  /** Anchor on its letter's page: `person-adam`, `term-cubit`. */
  key: string;
  group: GlossaryGroup;
  /** Shown above the name: "Person", "Concept", "Length". */
  label: string;
  name: string;
  /** Other names a search should find ("Abram", "cubits"). */
  aliases: string[];
  summary: string;
  portrait?: string;
  say?: Say;
  original?: OriginalName;
  /** The full Then & Now entry, for terms. */
  more?: string;
  /** Its deep dive, if it has one. */
  dive?: string;
  /** Ideas that tag it, in book then reading order. */
  appears: { href: string; title: string; book: string }[];
  /** How many `appears` there were before the page cut the list to the
   * few it shows. */
  appearsTotal?: number;
};

/** How many "Read in" links an entry on the glossary page shows (SHOWN in
 * glossary-browser.tsx, which is client code and can't import this). */
export const GLOSSARY_SHOWN = 3;

const ENTITY = {
  person: { group: "People", label: "Person", tag: "people" },
  place: { group: "Places", label: "Place", tag: "places" },
  object: { group: "Objects", label: "Object", tag: "objects" },
  theme: { group: "Concepts", label: "Concept", tag: "themes" },
} as const;

const TERM_GROUP: Record<ThenNow["kind"], GlossaryGroup> = {
  length: "Measures, money and time",
  weight: "Measures, money and time",
  money: "Measures, money and time",
  volume: "Measures, money and time",
  time: "Measures, money and time",
  role: "Roles and customs",
  custom: "Roles and customs",
  word: "Words",
};

/** The anchor for an entity or term, so other pages can link straight to it. */
export const glossaryKey = (kind: string, id: string) =>
  `${kind in ENTITY ? kind : "term"}-${id}`;

export function glossaryEntries(): GlossaryEntry[] {
  const ideas = visibleBooks().flatMap((b) =>
    visibleIdeas(b.id).map((i) => ({ book: b, idea: i })),
  );

  const entities = getContent()
    .entities.filter(isVisible)
    .map((e): GlossaryEntry => {
      const k = ENTITY[e.kind];
      const dive = diveFor(e.kind, e.id);
      return {
        ...(dive ? { dive: `/deep-dives/${dive.id}` } : {}),
        key: glossaryKey(e.kind, e.id),
        more: `/glossary/${glossaryKey(e.kind, e.id)}`,
        group: k.group,
        label: k.label,
        name: e.name,
        aliases: e.aliases,
        summary: e.summary,
        say: e.say,
        original: e.original,
        portrait: getPortrait(e.portrait) ? e.portrait : undefined,
        appears: ideas
          .filter(({ idea }) => idea.tags[k.tag].includes(e.id))
          .map(({ book, idea }) => ({
            href: ideaHref(book.id, idea.id),
            title: idea.title,
            book: book.title,
          })),
      };
    });

  const terms = visibleReference().map((t): GlossaryEntry => ({
    key: glossaryKey("term", t.id),
    group: TERM_GROUP[t.kind],
    label: THEN_NOW_KIND_LABEL[t.kind],
    // "cubit" → "Cubit": the list is alphabetical by its first letter
    name: t.term.charAt(0).toUpperCase() + t.term.slice(1),
    // "Birthright" (a form for the start of a sentence) is not another name
    aliases: [
      ...new Map(
        t.forms
          .filter((f) => f.toLowerCase() !== t.term.toLowerCase())
          .map((f) => [f.toLowerCase(), f]),
      ).values(),
    ],
    summary: t.summary,
    more: `/reference/${t.id}`,
    portrait: standIn(termStandInKind(t)),
    appears: [],
  }));

  return [...entities, ...terms].sort((a, b) =>
    a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );
}

/**
 * The entries as the pages send them to the browser: only the "Read in" links
 * a card shows, with how many there were. The full lists were 454 KB of the
 * page (the audit, 2026-12-09).
 */
export const glossaryCards = (): GlossaryEntry[] =>
  glossaryEntries().map((e) => ({
    ...e,
    appears: e.appears.slice(0, GLOSSARY_SHOWN),
    appearsTotal: e.appears.length,
  }));

/** The letters with a page: those some entry is filed under, in order. */
export const glossaryLetters = (): string[] =>
  [...new Set(glossaryEntries().map((e) => letterOf(e.name)))].sort();
