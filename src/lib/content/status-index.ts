/**
 * Everything built so far, one row each with a link, for the hidden index
 * behind /tfl/progress (Rob, 2026-12-09: "add links to everything in the status
 * page so its easy to find examples of things that are ready ... searchable
 * by type of thing ... like a index"). Read from the content files when the
 * page renders, like the matrix.
 */
import { ideaHref } from "@/lib/idea-href";
import { bibleHref } from "@/lib/bible/bible-href";
import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { glossaryKey } from "@/lib/glossary";
import { sheetEntries } from "@/lib/content/mvp-status";

export const INDEX_TYPES = [
  { id: "book", label: "Books" },
  { id: "idea", label: "Key ideas" },
  { id: "chapter", label: "Chapters" },
  { id: "glossary", label: "Glossary" },
  { id: "term", label: "Words" },
  { id: "path", label: "Paths" },
  { id: "journey", label: "Journeys" },
  { id: "dive", label: "Deep dives" },
  { id: "era", label: "Era front doors" },
  { id: "beyond", label: "Beyond" },
] as const;

export type IndexType = (typeof INDEX_TYPES)[number]["id"];

export type IndexItem = {
  type: IndexType;
  title: string;
  /** A short line under the title: the book, the kind of entry. */
  sub?: string;
  href: string;
  /** The OSIS books it belongs to, for the status matrix's links. */
  books?: string[];
  /** What it has, as words the search box matches: "narrated", "full sheet". */
  has: string[];
  draft: boolean;
};

const ROOT = process.cwd();
const at = (...p: string[]) => join(ROOT, ...p);
const json = <T>(...p: string[]): T | undefined =>
  existsSync(at(...p))
    ? (JSON.parse(readFileSync(at(...p), "utf8")) as T)
    : undefined;
const files = (...p: string[]) =>
  existsSync(at(...p))
    ? readdirSync(at(...p)).filter((f) => f.endsWith(".json"))
    : [];
const each = <T>(...p: string[]) => files(...p).map((f) => json<T>(...p, f)!);
const isDraft = (x: { status?: string }) => !x.status || x.status === "draft";

type Titled = { id: string; title?: string; status?: string };

export function statusIndex(): IndexItem[] {
  const items: IndexItem[] = [];
  const ideaArt = json<{ ideas: Record<string, unknown> }>(
    "content/art/ideas.json",
  )!.ideas;
  const chapterArt = json<{ chapters: Record<string, unknown> }>(
    "content/art/chapters.json",
  )!.chapters;
  const beds = json<{
    clips: Record<string, { kind?: string }>;
    chapters: Record<string, { clip: string }[]>;
    approved?: string[];
  }>("data/audio/beds.json")!;

  for (const b of BOOKS) {
    const slug = bookSlug(b);
    const dir = ["content/books", slug];
    const card = json<{ status?: string }>(...dir, "book.json");
    const ideas = each<Titled & { card?: unknown }>(...dir, "ideas");
    const quizzes = new Set(
      files(...dir, "quizzes").map((f) => f.slice(0, -5)),
    );
    if (card || ideas.length) {
      items.push({
        type: "book",
        title: b.name,
        sub: `${ideas.length} key ideas · ${b.chapters} chapters`,
        href: `/read/${slug}`,
        books: [b.osis],
        has: [
          card && "book card",
          existsSync(at(...dir, "map.json")) && "map",
          existsSync(at(...dir, "reception.json")) && "through the ages",
          existsSync(at("public/art/books", slug, "hero.webp")) && "cover",
          existsSync(at("public/art/books", slug, "author.webp")) &&
            "overview pictures",
        ].filter((x): x is string => !!x),
        draft: card ? isDraft(card) : true,
      });
    }
    for (const i of ideas) {
      items.push({
        type: "idea",
        title: i.title ?? i.id,
        sub: b.name,
        href: ideaHref(slug, i.id),
        books: [b.osis],
        has: [
          quizzes.has(i.id) && "quiz",
          ideaArt[`${slug}/${i.id}`] && "picture",
          i.card && "card",
        ].filter((x): x is string => !!x),
        draft: isDraft(i),
      });
    }
    const chapterQuiz = new Set(
      files(...dir, "chapters")
        .map((f) => /-chapter-(\d+)\.json$/.exec(f)?.[1])
        .filter(Boolean)
        .map(Number),
    );
    for (let n = 1; n <= b.chapters; n++) {
      const cue = json<{ scenes?: { summary?: string }[]; status?: string }>(
        ...dir,
        "cues",
        `${n}.json`,
      );
      const key = `${b.osis} ${n}`;
      const placed = beds.chapters[key] ?? [];
      const kinds = new Set(placed.map((p) => beds.clips[p.clip]?.kind));
      const has = [
        chapterQuiz.has(n) && "quiz",
        cue && "cues",
        cue?.scenes?.some((s) => s.summary) && "scene summaries",
        existsSync(at("data/audio/bsb", b.osis, `${n}.json`)) && "narrated BSB",
        existsSync(at("data/audio/kjv", b.osis, `${n}.json`)) && "narrated KJV",
        kinds.has("music") && "music",
        kinds.has("sound") && "scene sound",
        beds.approved?.includes(key) && "sound heard",
        chapterArt[key] && "picture",
        existsSync(at("content/speech", slug, `${n}.json`)) && "dialogue",
      ].filter((x): x is string => !!x);
      if (!has.length) continue;
      items.push({
        type: "chapter",
        title: `${b.name} ${n}`,
        href: bibleHref(b.osis, n),
        books: [b.osis],
        has,
        draft: cue ? isDraft(cue) : true,
      });
    }
  }

  const sheets = new Map(sheetEntries().map((e) => [e.id, e]));
  for (const [folder, kind] of [
    ["people", "person"],
    ["places", "place"],
    ["themes", "theme"],
    ["groups", "group"],
    ["beings", "being"],
  ] as const) {
    for (const e of each<{
      id: string;
      kind: string;
      name: string;
      status?: string;
      location?: unknown;
      say?: unknown;
      sheet?: { type?: string };
    }>("content", folder)) {
      const s = sheets.get(e.id);
      items.push({
        type: "glossary",
        title: e.name,
        sub: e.sheet?.type ?? kind,
        href: `/glossary/${glossaryKey(e.kind, e.id)}`,
        books: s ? [...s.books] : undefined,
        has: [
          s?.filled && "full sheet",
          s?.needsFull && !s.filled && "sheet to do",
          e.location && "on map",
          e.say && "say it",
        ].filter((x): x is string => !!x),
        draft: isDraft(e),
      });
    }
  }
  for (const t of each<{
    id: string;
    term: string;
    kind: string;
    status?: string;
    refs?: string[];
  }>("content", "reference")) {
    const s = sheets.get(t.id);
    items.push({
      type: "term",
      title: t.term,
      sub: t.kind,
      href: `/reference/${t.id}`,
      books: [
        ...new Set([
          ...(s?.books ?? []),
          ...(t.refs ?? []).map((r) => r.split(/[ .]/)[0]),
        ]),
      ],
      has: [
        s?.filled && "full sheet",
        s?.needsFull && !s.filled && "sheet to do",
      ].filter((x): x is string => !!x),
      draft: isDraft(t),
    });
  }

  for (const p of each<Titled & { kind?: string }>("content", "paths"))
    items.push({
      type: "path",
      title: p.title ?? p.id,
      sub: p.kind,
      href: `/paths/${p.id}`,
      has: [],
      draft: isDraft(p),
    });
  for (const j of each<Titled & { era?: string }>("content", "journeys"))
    items.push({
      type: "journey",
      title: j.title ?? j.id,
      sub: j.era,
      href: `/atlas?journey=${j.id}`,
      has: [],
      draft: isDraft(j),
    });
  for (const d of each<Titled & { entity?: string; dek?: string }>(
    "content",
    "deep-dives",
  ))
    items.push({
      type: "dive",
      title: d.entity?.split(":")[1] ?? d.id,
      sub: d.dek,
      href: `/deep-dives/${d.id}`,
      has: [],
      draft: isDraft(d),
    });
  const doors =
    json<{ eras: Record<string, { name?: string; status?: string }> }>(
      "content/era-doors.json",
    )?.eras ?? {};
  for (const [id, door] of Object.entries(doors))
    items.push({
      type: "era",
      title: door.name ?? id,
      href: `/eras/${id}`,
      has: [],
      draft: isDraft(door),
    });
  for (const id of existsSync(at("content/beyond"))
    ? readdirSync(at("content/beyond"))
    : []) {
    const era = json<Titled & { span?: string }>(
      "content/beyond",
      id,
      "era.json",
    );
    if (era)
      items.push({
        type: "beyond",
        title: era.title ?? id,
        sub: era.span,
        href: `/beyond#${id}`,
        has: [],
        draft: isDraft(era),
      });
  }
  return items;
}
