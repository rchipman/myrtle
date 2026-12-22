import { existsSync, readFileSync } from "node:fs";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Narration names",
  robots: { index: false },
};

/**
 * Hear how the narrator says the names it says more than one way
 * (narration-names-audit). Each flagged name lists its ways, the vowels a
 * phoneme recognizer heard (scripts/audio/names-audit.py), with a few takes
 * to play, Bob Souer's take beside them, and the respelling try-out.
 * Dev only; the data is data/audio/names-audit/flags.json.
 */
export const instant = false;

type Take = { clip: string; at: number; to: number; ph: string };
type Way = { sig: string; n: number; ph: string; sample: Take[] };
type Flag = {
  takes: number;
  ways: Way[];
  split: boolean;
  unlikeBob: boolean;
  bob: {
    src: string;
    start: number;
    end: number;
    ph: string;
    sig: string;
  } | null;
};
type Tryout = {
  id: string;
  name: string;
  say: string;
  sent: string;
  ph?: string;
  at?: number;
  to?: number;
};

const read = <T,>(f: string): T | null =>
  existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as T) : null;

const manifests = new Map<string, Record<string, { src: string }>>();
function srcOf(clip: string): string {
  const [path, key] = clip.split(/\/(.+)/);
  if (!manifests.has(path))
    manifests.set(path, read(`data/audio/narration/${path}.json`) ?? {});
  return manifests.get(path)?.[key]?.src ?? "";
}
const span = (src: string, a: number, b: number) =>
  `${src}#t=${Math.max(0, a - 120) / 1000},${(b + 120) / 1000}`;

const CONTROLS = ["shinar", "babel"];

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ all?: string }>;
}) {
  const all = (await searchParams).all !== undefined;
  const flags =
    read<Record<string, Flag>>("data/audio/names-audit/flags.json") ?? {};
  const tryout = read<Tryout[]>("data/audio/names-audit/tryout.json") ?? [];
  const names = Object.entries(flags)
    .filter(
      ([k, v]) => all || CONTROLS.includes(k) || (v.split && v.takes >= 8),
    )
    .sort(
      (a, b) =>
        Number(CONTROLS.includes(b[0])) - Number(CONTROLS.includes(a[0])) ||
        (b[1].ways[1]?.n ?? 0) - (a[1].ways[1]?.n ?? 0),
    )
    .slice(0, all ? undefined : 40);
  return (
    <main className="mx-auto max-w-4xl p-4 font-ui text-sm">
      <h1 className="text-lg">How the narrator says its names</h1>
      <p className="mt-2 max-w-prose">
        Each name below is said more than one way, by a phoneme
        recognizer&apos;s ear (a rough one: it drops and adds sounds, so listen
        before you trust it). Ways are the vowels heard, most common first, with
        takes to play (the 40 strongest; add ?all for all{" "}
        {Object.keys(flags).length} flagged). Bob Souer&apos;s take of the name
        is last in each row. Shinar and Babel come first, the two you heard.
      </p>
      {names.map(([name, f]) => (
        <section key={name} className="mt-6 border-t border-rule pt-3">
          <h2 className="text-base capitalize">
            {name}{" "}
            <span className="text-ink-faint">
              {f.takes} takes{f.unlikeBob ? ", unlike Bob" : ""}
            </span>
          </h2>
          {f.ways.slice(0, 4).map((w) => (
            <div key={w.sig} className="mt-2">
              <p>
                <b>{w.sig}</b> · {w.n} ·{" "}
                <span className="font-mono">{w.ph}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {w.sample.slice(0, 3).map((t) => (
                  <audio
                    key={`${t.clip}${t.at}`}
                    controls
                    preload="none"
                    className="h-8"
                    src={span(srcOf(t.clip), t.at, t.to)}
                  />
                ))}
              </div>
            </div>
          ))}
          {f.bob && (
            <p className="mt-2">
              Bob · <b>{f.bob.sig}</b> ·{" "}
              <span className="font-mono">{f.bob.ph}</span>{" "}
              <audio
                controls
                preload="none"
                className="inline h-8 align-middle"
                src={span(f.bob.src, f.bob.start, f.bob.end)}
              />
            </p>
          )}
        </section>
      ))}
      {tryout.length > 0 && (
        <section className="mt-8 border-t border-rule pt-3">
          <h2 className="text-base">Does a respelling hold?</h2>
          <p className="mt-1 max-w-prose">
            Three lines a name, voiced with the respelling in the text. Heard as
            sounds in the last column.
          </p>
          <ul className="mt-2 space-y-1">
            {tryout.map((c) => (
              <li key={c.id}>
                <audio
                  controls
                  preload="none"
                  className="mr-2 inline h-8 align-middle"
                  src={`/audio/names-tryout/${c.id}.mp3`}
                />
                {c.sent} ·{" "}
                <span className="font-mono">{c.ph ?? "not read yet"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
