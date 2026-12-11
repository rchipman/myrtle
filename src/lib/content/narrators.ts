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
 * Untimed, it is not offered there. Nothing is hosted: the readings stream
 * from openbible.com.
 */
export type Version = "BSB" | "KJV";

export type Narrator = {
  id: string;
  version: Version;
  name: string;
  /** A computer voice: the player says so wherever one reads. */
  ai: boolean;
  /** Where its timings are kept, under data/audio/. */
  dir: string;
};

export const NARRATORS: readonly Narrator[] = [
  { id: "souer", version: "BSB", name: "Bob Souer", ai: false, dir: "bsb" },
  { id: "sophia", version: "BSB", name: "Sophia", ai: true, dir: "bsb-sophia" },
  { id: "david", version: "BSB", name: "David", ai: true, dir: "bsb-david" },
  {
    id: "arabella",
    version: "BSB",
    name: "Arabella",
    ai: true,
    dir: "bsb-arabella",
  },
  {
    id: "frederick-surrey",
    version: "BSB",
    name: "Frederick Surrey",
    ai: true,
    dir: "bsb-frederick-surrey",
  },
  {
    id: "armenta",
    version: "KJV",
    name: "Michael Armenta",
    ai: false,
    dir: "kjv",
  },
  { id: "sophia", version: "KJV", name: "Sophia", ai: true, dir: "kjv-sophia" },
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

/** The listener's pick for a version, kept per device. */
export const narratorKey = (version: Version) =>
  `myrtle:narrator-${version.toLowerCase()}`;
