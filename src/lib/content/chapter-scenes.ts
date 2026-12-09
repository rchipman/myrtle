/**
 * The painted scenes along a chapter, for the foot of the chapter page (Rob,
 * 2026-12-08: "the scene vingettes are so cool, maybe we could use them on
 * the reading page too? ... bottom of the page for sure"): from each verse,
 * the scene it is in: the room, where it is set indoors
 * (data/atlas/interiors.json); the place a verse names; else the sea while
 * a sea sound plays under it (calm, storm or the deep); else the place
 * last named (before the first, the first), as on the Atlas
 * (lib/scene-kind.ts). Only kinds with a wide scene painted count, so a
 * chapter whose places have none shows nothing.
 */
import "server-only";
import { cacheLife } from "next/cache";
import { atlasSketches, land } from "@/lib/atlas";
import { chapterLinks } from "@/lib/content/chapter-links";
import { chapterEra } from "@/lib/content/name-reach";
import { chapterBeds } from "@/lib/content/sound-beds";
import interiors from "../../../data/atlas/interiors.json";
import verseIndex from "../../../data/bible/bsb/index.json";
import { BOOKS } from "@/lib/bible/books";
import {
  SCENE_BANDS,
  SEA_SOUNDS,
  bandOf,
  sceneKind,
  seaKind,
} from "@/lib/scene-kind";

/** A stretch of verses and its scene: public/art/atlas/band-{band}.webp,
 * one of the kind's three paintings, steady for the chapter. */
const VERSES = verseIndex.chapters as Record<string, number[]>;

export type SceneRun = { from: number; band: string };

/** The stretches of the chapter set indoors (data/atlas/interiors.json). */
export function inside(osis: string, chapter: number) {
  const runs =
    (interiors.chapters as Record<string, { at: string; scene: string }[]>)[
      `${osis} ${chapter}`
    ] ?? [];
  return runs.map(({ at, scene }) => {
    const [from, to = from] = at.split("-").map(Number);
    return { from, to, scene };
  });
}

export function chapterScenes(
  osis: string,
  chapter: number,
  verses: number,
): SceneRun[] {
  const era = chapterEra(osis, chapter);
  const named = new Map<number, string>();
  for (const p of chapterLinks(osis, chapter).places) {
    const kind = sceneKind(land(p.ours?.id ?? p.id), era);
    if (!SCENE_BANDS.has(kind)) continue;
    // the first place a verse names is its scene
    for (const v of p.verses) if (!named.has(v)) named.set(v, kind);
  }
  const seas = chapterBeds(osis, chapter).beds.filter((b) =>
    SEA_SOUNDS.has(b.clip.id),
  );
  const rooms = inside(osis, chapter).filter((r) => SCENE_BANDS.has(r.scene));
  const first = named.get(Math.min(...named.keys()));
  const seed = `${osis} ${chapter}`;
  const runs: SceneRun[] = [];
  let place = first;
  for (let v = 1; v <= verses; v++) {
    place = named.get(v) ?? place;
    const room = rooms.find((r) => r.from <= v && v <= r.to)?.scene;
    const sea = seas.find((b) => b.from <= v && v <= b.to);
    // indoors, the room; a verse that names a place is there, even with
    // the sea heard (a port); else the sea while it is heard
    const kind = room ?? named.get(v) ?? (sea ? seaKind(sea.clip.id) : place);
    const band = kind && bandOf(kind, seed);
    if (band && runs.at(-1)?.band !== band) runs.push({ from: v, band });
  }
  return runs;
}

/** The medallion of each place the chapter names, by its id in the index of
 * names: its own portrait, else its kind's sketch, as the Atlas draws a
 * place the reading names (atlas-map.tsx). For the chapter's small map, to
 * show while the verse naming it is read (Rob, 2026-12-08: "the same
 * medallion zoom as the main atlas while reading"). */
export function chapterMedals(
  osis: string,
  chapter: number,
): Record<string, string> {
  const era = chapterEra(osis, chapter);
  const sketches = atlasSketches();
  return Object.fromEntries(
    chapterLinks(osis, chapter).places.flatMap((p) => {
      const medal =
        p.portrait ?? sketches[sceneKind(land(p.ours?.id ?? p.id), era)];
      return medal ? [[p.id, medal]] : [];
    }),
  );
}

/** Where each painted scene shows, for the scenes page (Rob, 2026-12-08:
 * "maybe we should build a gallery page for it like our sources, sounds and
 * music pages ... to say where and when they are used"): by painting
 * (band-{band}.webp), each chapter and the verses it covers. */
export async function sceneUses(): Promise<
  Record<string, { osis: string; chapter: number; from: number; to: number }[]>
> {
  "use cache";
  cacheLife("max");
  const uses: Record<
    string,
    { osis: string; chapter: number; from: number; to: number }[]
  > = {};
  for (const b of BOOKS) {
    const counts = VERSES[b.osis] ?? [];
    counts.forEach((verses, i) => {
      const runs = chapterScenes(b.osis, i + 1, verses);
      runs.forEach((r, j) => {
        const to = (runs[j + 1]?.from ?? verses + 1) - 1;
        (uses[r.band] ??= []).push({
          osis: b.osis,
          chapter: i + 1,
          from: r.from,
          to,
        });
      });
    });
  }
  return uses;
}
