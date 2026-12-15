import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { CREATION, INTERIORS, SCENE_BANDS, STORIES } from "@/lib/scene-kind";
import verseIndex from "../../../../../data/bible/bsb/index.json";
import {
  SoundBedBoard,
  type BoardBook,
  type BoardClip,
  type BoardMood,
  type BoardSceneKind,
} from "./board";

export const metadata: Metadata = {
  title: "Sound beds · Design system",
  robots: { index: false },
};

/**
 * The sound bed picker (Rob, 2026-12-11: "a sound bed selector or
 * recategorizer page i can manage, similar to the eyebrow page where i can
 * make changes and then get them back to you"). Every chapter's music and
 * scene sound, stretch by stretch, to hear and swap; the mood playlists, to
 * move a piece between moods; and boxes to ask for new pieces. Changes stay
 * on this device and go back as JSON. Dev only: nothing here changes
 * data/audio/beds.json or the reader until the JSON is applied.
 */

type BedsFile = {
  approved?: string[];
  clips: Record<
    string,
    {
      kind: "music" | "sound";
      src: string;
      title: string;
      credit: string;
      gain?: number;
    }
  >;
  chapters: Record<string, Array<{ at: string; clip: string }>>;
};
type MoodsFile = { moods: Record<string, { label: string; clips: string[] }> };
type Scene = { at: string; title?: string };

const VERSES = verseIndex.chapters as Record<string, number[]>;

function json<T>(path: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), path), "utf8")) as T;
}

const span = (at: string) => {
  const [a, b = a] = at.split("-").map(Number);
  return [a, b] as const;
};

/** The scene titles a stretch covers, from the chapter's cues. */
function sceneLabel(scenes: Scene[], at: string) {
  const [a, b] = span(at);
  const hit = scenes.filter((s) => {
    const [x, y] = span(s.at);
    return x <= b && y >= a && s.title;
  });
  if (hit.length === 0) return undefined;
  const first = hit[0].title!;
  return hit.length > 1 ? `${first} +${hit.length - 1}` : first;
}

function scenesOf(slug: string, chapter: number): Scene[] {
  const file = join(
    process.cwd(),
    `content/books/${slug}/cues/${chapter}.json`,
  );
  if (!existsSync(file)) return [];
  return (
    (JSON.parse(readFileSync(file, "utf8")) as { scenes?: Scene[] }).scenes ??
    []
  );
}

function load() {
  const beds = json<BedsFile>("data/audio/beds.json");
  const moods = json<MoodsFile>("data/audio/moods.json").moods;
  const moodOf = new Map<string, string>();
  for (const [id, m] of Object.entries(moods))
    for (const c of m.clips) moodOf.set(c, id);

  const clips: BoardClip[] = Object.entries(beds.clips).map(([id, c]) => ({
    id,
    kind: c.kind,
    src: c.src,
    title: c.title,
    credit: c.credit,
    mood: moodOf.get(id),
    gain: c.gain ?? 1,
  }));
  const moodRows: BoardMood[] = Object.entries(moods).map(([id, m]) => ({
    id,
    label: m.label,
    clips: m.clips,
  }));
  const approved = new Set(beds.approved ?? []);
  const books: BoardBook[] = BOOKS.map((b) => {
    const slug = bookSlug(b);
    const counts = VERSES[b.osis] ?? [];
    return {
      osis: b.osis,
      name: b.name,
      chapters: counts.map((verses, i) => {
        const key = `${b.osis} ${i + 1}`;
        const scenes = scenesOf(slug, i + 1);
        return {
          key,
          verses,
          heard: approved.has(key),
          stretches: (beds.chapters[key] ?? []).map(({ at, clip }) => ({
            at,
            clip,
            scene: sceneLabel(scenes, at),
          })),
        };
      }),
    };
  });
  return { clips, moods: moodRows, books, sceneKinds: sceneKinds() };
}

/** Every kind of scene with a painting, for the scene menus: grouped, and
 * named in plain words ("place-levant-large" as "Levant: large"). */
function sceneKinds(): BoardSceneKind[] {
  const rooms = new Set<string>(INTERIORS);
  const days = new Set<string>(CREATION);
  const stories = new Set<string>(STORIES);
  const words = (id: string) =>
    id
      .replace(/^(place|interior|creation|story|sea)-/, "")
      .replace(/^(levant|greco-roman|mesopotamian|egyptian)-/, "$1: ")
      .replaceAll("-", " ")
      .replace(/^./, (c) => c.toUpperCase());
  const group = (id: string) =>
    rooms.has(id)
      ? "Rooms and courts"
      : stories.has(id)
        ? "Great moments"
        : days.has(id)
          ? "Days of creation"
          : /^place-(levant|greco-roman|mesopotamian|egyptian)/.test(id)
            ? "Towns and cities"
            : "Land and sea";
  const order = [
    "Land and sea",
    "Towns and cities",
    "Rooms and courts",
    "Great moments",
    "Days of creation",
  ];
  return [...SCENE_BANDS]
    .map((id) => ({
      id,
      label: id.startsWith("sea-")
        ? `Sea: ${words(id).toLowerCase()}`
        : words(id),
      group: group(id),
    }))
    .sort(
      (a, b) =>
        order.indexOf(a.group) - order.indexOf(b.group) ||
        a.label.localeCompare(b.label),
    );
}

export default function SoundBedsPage() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const { clips, moods, books, sceneKinds } = load();
  const placed = books.reduce(
    (n, b) => n + b.chapters.filter((c) => c.stretches.length > 0).length,
    0,
  );
  const total = books.reduce((n, b) => n + b.chapters.length, 0);
  return (
    <main className="mx-auto max-w-[96rem] px-5 pt-10 pb-56 sm:px-8">
      <header className="mb-10 flex flex-wrap items-start justify-between gap-6 border-b border-rule pb-8">
        <div>
          <Link
            href="/tfl/design-system"
            className="font-ui text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            ← Design system
          </Link>
          <h1 className="mt-4 font-reading text-4xl font-medium">
            Sound beds: hear, swap and sort
          </h1>
          <p className="mt-2 max-w-3xl font-ui text-sm text-ink-muted">
            Development only. Every chapter’s music and scene sound, stretch by
            stretch ({placed} of {total} chapters placed, all chosen without
            listening). Pick a book, play a piece, and swap it from the menu
            (the new piece plays at once); the piece placed now is my pick and
            is marked. Tick “Heard, keep” when a chapter sounds right, and leave
            a note where it needs something else. Below the books you can move a
            piece to another mood playlist, set its level in dB by ear, and ask
            for new pieces. Under each chapter is the painted scene at the foot
            of its page: swap it, or mark it wrong for me to pick again (“Set by
            hand” scenes are my picks; the rest come from the place the verses
            name). Your changes stay on this device. When you are done, copy or
            download the JSON from the box at the bottom right and hand it back.
            Nothing here changes the reader until the JSON is applied.
          </p>
        </div>
        <ThemeToggle />
      </header>
      <SoundBedBoard
        clips={clips}
        moods={moods}
        books={books}
        sceneKinds={sceneKinds}
      />
    </main>
  );
}
