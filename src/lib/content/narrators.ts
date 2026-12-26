/**
 * The voices a listener can pick to read a chapter aloud (Rob, 2026-12-11:
 * "add the ai voice options for BSB and KJV and swap to that when the KJV
 * narrator isnt available with a call out").
 *
 * Each version has one human default (Bob Souer for the BSB, Michael Armenta
 * for the KJV) and openbible.com's AI voices, the ones on the narrator
 * samples page (/narrators). The AI voices read every chapter in the same
 * voice, so they stand in wherever the default has no reading: the player
 * says so. The openbible.com KJV voice Rob passed over on 2026-12-07 ("very
 * dramatic") is left out.
 *
 * A voice plays a chapter only once its reading is timed for read-along
 * (scripts/audio/align.py --voice <id>), in data/audio/<dir>/<OSIS>/<ch>.json.
 * Untimed, it is not offered there. The readings stream from Myrtle's media
 * host while the mirror is on (readings-mirror-r2), else from their own sites.
 */
import { READINGS_MIRROR } from "@/lib/media";

export type Version = "BSB" | "KJV";

export type Narrator = {
  id: string;
  version: Version;
  name: string;
  /** A computer voice: the player says so wherever one reads. */
  ai: boolean;
  /** Where its timings are kept, under data/audio/. */
  dir: string;
  /** How far its readings are raised (or lowered) to play as loud as the
   * narrator, in dB (narrator-reader-loudness-match): the narrator's median
   * EBU R128 loudness less this voice's, over ten chapters across both
   * testaments (scripts/audio/reader-loudness.mjs). */
  gainDb: number;
};

/*
 * Gains measured 2026-12-24 against the narrator's -17.5 LUFS (Sulafat, ten
 * clips): Bob Souer -20.0, Sophia -21.4, David -15.8, Arabella -24.8,
 * Frederick Surrey -22.9, Michael Armenta -23.2, Sophia (KJV) -22.9.
 */
export const NARRATORS: readonly Narrator[] = [
  {
    id: "souer",
    version: "BSB",
    name: "Bob Souer",
    ai: false,
    dir: "bsb",
    gainDb: 2.5,
  },
  {
    id: "sophia",
    version: "BSB",
    name: "Sophia",
    ai: true,
    dir: "bsb-sophia",
    gainDb: 3.9,
  },
  {
    id: "david",
    version: "BSB",
    name: "David",
    ai: true,
    dir: "bsb-david",
    gainDb: -1.8,
  },
  {
    id: "arabella",
    version: "BSB",
    name: "Arabella",
    ai: true,
    dir: "bsb-arabella",
    gainDb: 7.3,
  },
  {
    id: "frederick-surrey",
    version: "BSB",
    name: "Frederick Surrey",
    ai: true,
    dir: "bsb-frederick-surrey",
    gainDb: 5.4,
  },
  {
    id: "armenta",
    version: "KJV",
    name: "Michael Armenta",
    ai: false,
    dir: "kjv",
    gainDb: 5.6,
  },
  {
    id: "sophia",
    version: "KJV",
    name: "Sophia",
    ai: true,
    dir: "kjv-sophia",
    gainDb: 5.4,
  },
];

export function narratorsOf(version: Version): Narrator[] {
  return NARRATORS.filter((n) => n.version === version);
}

/** The version's human reader, played unless the listener picks another. */
export function defaultNarrator(version: Version): Narrator {
  return narratorsOf(version).find((n) => !n.ai)!;
}

/** The AI voice that reads a chapter the default reader skips. */
export function fallbackNarrator(version: Version): Narrator {
  return narratorsOf(version).find((n) => n.ai)!;
}

export function narratorById(
  version: Version,
  id: string,
): Narrator | undefined {
  return narratorsOf(version).find((n) => n.id === id);
}

/**
 * How far a reading by this reader is raised to the narrator's level, in dB:
 * found by name, as a reading names its reader. A reader not listed here
 * (another LibriVox reader standing in) plays as it is. The media host's
 * copies are made at the narrator's level (scripts/media/mirror-readings.mjs),
 * so with the mirror on nothing is raised: it would be raised twice.
 */
export function readerGainDb(
  version: Version,
  narrator: string,
  mirror: boolean = READINGS_MIRROR,
): number {
  if (mirror) return 0;
  return narratorsOf(version).find((n) => n.name === narrator)?.gainDb ?? 0;
}

/** The listener's pick for a version, kept per device. */
export const narratorKey = (version: Version) =>
  `myrtle:narrator-${version.toLowerCase()}`;
