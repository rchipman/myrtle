/**
 * The sound beds under a chapter's reading (data/audio/beds.json): loops of
 * music and of sea, storm, wind or crowd, each with its licence and credit, and for each chapter the stretches of verses they play under.
 * See src/components/bible/sound-bed.ts.
 */
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Bed, BedKind } from "@/components/bible/sound-bed";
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

function load(): BedsFile {
  const file = join(process.cwd(), "data/audio/beds.json");
  if (!existsSync(file)) return { clips: {}, chapters: {} };
  return JSON.parse(readFileSync(file, "utf8")) as BedsFile;
}

export function chapterBeds(osis: string, chapter: number) {
  const data = load();
  const beds: Bed[] = [];
  const used: Array<BedSource & { id: string }> = [];
  for (const { at, clip } of data.chapters[`${osis} ${chapter}`] ?? []) {
    const src = data.clips[clip];
    if (!src) continue;
    const [a, b = a] = at.split("-").map(Number);
    beds.push({
      from: a,
      to: b,
      clip: { id: clip, src: src.src, gain: src.gain ?? 1, kind: src.kind },
    });
    if (!used.some((u) => u.id === clip)) used.push({ id: clip, ...src });
  }
  const key = `${osis} ${chapter}`;
  const status: Status = data.approved?.includes(key) ? "approved" : "draft";
  return { beds, credits: used, status };
}

/** Every clip we host, with the chapters it plays under, for the page that
 * lets a reader hear each one on its own (/sounds). */
export function allBeds() {
  const data = load();
  return Object.entries(data.clips).map(([id, src]) => ({
    id,
    ...src,
    chapters: Object.entries(data.chapters)
      .filter(([, list]) => list.some((b) => b.clip === id))
      .map(([key]) => ({
        key,
        status: (data.approved?.includes(key) ? "approved" : "draft") as Status,
      })),
  }));
}
