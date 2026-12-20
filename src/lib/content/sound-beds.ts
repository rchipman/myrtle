/**
 * The sound beds under a chapter's reading (data/audio/beds.json): loops of
 * music and of sea, storm, wind or crowd, each with its licence and credit, and for each chapter the stretches of verses they play under.
 * See src/components/bible/sound-bed.ts.
 */
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Bed, BedClip, BedKind } from "@/components/bible/sound-bed";
import type { Status } from "@/lib/content/schema";

export type BedSource = {
  /** Music, or the sound of the scene: the two play together. */
  kind: BedKind;
  /** The file, kept under public/audio/beds. */
  src: string;
  title: string;
  credit: string;
  license: string;
  sourceUrl: string;
  /** When it was written, where known (music: from the file's own tags). */
  year?: number;
  /** Loudness against the others, 1 as a rule. */
  gain?: number;
};

type BedsFile = {
  /** Chapters whose sounds Rob has listened to in place and found right;
   * any other chapter's sounds play marked draft (Rob, 2026-12-08: "a flag
   * per chapter where i need to listen ... and have them be draft until
   * then"). Only Rob's say-so adds to it. */
  approved?: string[];
  clips: Record<string, BedSource>;
  /** "Jonah 1": stretches of verses ("4-16") and the clip under them. */
  chapters: Record<string, Array<{ at: string; clip: string }>>;
};

/** Mood playlists for the music (data/audio/moods.json): when a piece has
 * played long enough the player fades to the next piece in its mood. */
type MoodsFile = { moods: Record<string, { label: string; clips: string[] }> };

function loadMoods(): MoodsFile {
  const file = join(process.cwd(), "data/audio/moods.json");
  if (!existsSync(file)) return { moods: {} };
  return JSON.parse(readFileSync(file, "utf8")) as MoodsFile;
}

/** The mood a clip belongs to, if any. */
export function moodOf(clip: string) {
  for (const [id, m] of Object.entries(loadMoods().moods))
    if (m.clips.includes(clip)) return { id, label: m.label, clips: m.clips };
  return undefined;
}

function load(): BedsFile {
  const file = join(process.cwd(), "data/audio/beds.json");
  if (!existsSync(file)) return { clips: {}, chapters: {} };
  return JSON.parse(readFileSync(file, "utf8")) as BedsFile;
}

/** One hosted clip as a player takes it, with its mood playlist. */
export function bedClip(clip: string, data = load()): BedClip | undefined {
  const src = data.clips[clip];
  if (!src) return undefined;
  const list = (moodOf(clip)?.clips ?? []).flatMap((id) => {
    const c = data.clips[id];
    return c ? [{ id, src: c.src, gain: c.gain ?? 1, kind: c.kind }] : [];
  });
  return {
    id: clip,
    src: src.src,
    gain: src.gain ?? 1,
    kind: src.kind,
    ...(list.length > 1 ? { list } : {}),
  };
}

/** A clip's name and maker, for the note that names it. */
export function clipPiece(clip: string, data = load()) {
  const c = data.clips[clip];
  return c && { title: c.title, credit: c.credit, year: c.year };
}

export function chapterBeds(osis: string, chapter: number) {
  const data = load();
  const beds: Bed[] = [];
  const used: Array<BedSource & { id: string }> = [];
  for (const { at, clip: id } of data.chapters[`${osis} ${chapter}`] ?? []) {
    const src = data.clips[id];
    const clip = bedClip(id, data);
    if (!src || !clip) continue;
    const [a, b = a] = at.split("-").map(Number);
    beds.push({ from: a, to: b, clip });
    if (!used.some((u) => u.id === id)) used.push({ id, ...src });
  }
  const key = `${osis} ${chapter}`;
  const status: Status = data.approved?.includes(key) ? "approved" : "draft";
  return { beds, credits: used, status };
}

/**
 * What the corner sound widget offers (global-sound-widget, mock B): a
 * soundscape by music mood (its first piece, with the mood's playlist) and
 * by the sound of a scene, and every piece's name for the widget to say
 * what plays. Fetched by the widget from /api/sounds.
 */
export type SoundCatalog = {
  moods: Array<{ id: string; label: string; clip: BedClip }>;
  scenes: Array<{ id: string; label: string; clip: BedClip }>;
  pieces: Record<string, { title: string; credit: string; year?: number }>;
};

export function soundCatalog(): SoundCatalog {
  const data = load();
  const moods = Object.entries(loadMoods().moods).flatMap(([id, m]) => {
    const clip = m.clips.map((c) => bedClip(c, data)).find(Boolean);
    return clip ? [{ id, label: m.label, clip }] : [];
  });
  const scenes = Object.entries(data.clips)
    .filter(([, c]) => c.kind === "sound")
    .flatMap(([id]) => {
      const clip = bedClip(id, data);
      // the chip says the short name ("Birdsong"); the title is a credit
      const label = id.charAt(0).toUpperCase() + id.slice(1);
      return clip ? [{ id, label, clip }] : [];
    });
  const pieces = Object.fromEntries(
    Object.entries(data.clips).map(([id, c]) => [
      id,
      { title: c.title, credit: c.credit, year: c.year },
    ]),
  );
  return { moods, scenes, pieces };
}

/** Every clip we host, with the chapters it plays under, for the page that
 * lets a reader hear each one on its own (/sounds). */
export function allBeds() {
  const data = load();
  return Object.entries(data.clips).map(([id, src]) => ({
    id,
    ...src,
    mood: moodOf(id)?.label,
    chapters: Object.entries(data.chapters)
      .filter(([, list]) => list.some((b) => b.clip === id))
      .map(([key]) => ({
        key,
        status: (data.approved?.includes(key) ? "approved" : "draft") as Status,
      })),
  }));
}
