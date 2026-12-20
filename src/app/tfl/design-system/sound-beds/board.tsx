"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  Check,
  Copy,
  Download,
  Music,
  Pause,
  Play,
  RotateCcw,
  Waves,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";

/**
 * The picks on /tfl/design-system/sound-beds: swaps per stretch, chapters heard and
 * kept, notes, mood moves and requests, saved on this device and exported
 * as JSON to hand back (the pattern the eyebrows review used, 2026-12-11).
 */

export type BoardClip = {
  id: string;
  kind: "music" | "sound";
  src: string;
  title: string;
  credit: string;
  mood?: string;
  /** Loudness against the others in the reader, 1 as a rule
   * (data/audio/beds.json). */
  gain: number;
};
/** A stretch of a chapter and its painting (public/art/atlas/band-{band}.webp),
 * set by hand (data/atlas/interiors.json) or from the place a verse names. */
export type BoardScene = {
  from: number;
  to: number;
  band: string;
  hand: boolean;
};
/** A kind of scene that can be picked, and its group in the menu. */
export type BoardSceneKind = { id: string; label: string; group: string };
export type BoardMood = { id: string; label: string; clips: string[] };
export type BoardStretch = { at: string; clip: string; scene?: string };
export type BoardChapter = {
  key: string;
  verses: number;
  heard: boolean;
  stretches: BoardStretch[];
};
export type BoardBook = {
  osis: string;
  name: string;
  chapters: BoardChapter[];
};

/** "" removes a scene sound. levels: a piece's loudness in dB against the
 * levelled file, where Rob has moved it. */
type Picks = {
  swaps: Record<string, string>;
  levels: Record<string, number>;
  /** "<chapter>@<from verse>": the kind of scene wanted ("" for wrong, pick
   * another), with the stretch and what it was, for the export. */
  scenes: Record<
    string,
    { to: string; was: string; at: string; hand: boolean }
  >;
  heard: Record<string, boolean>;
  notes: Record<string, string>;
  moods: Record<string, string>;
  requests: Record<string, string>;
};

const KEY = "myrtle:design:sound-bed-picks";
const NO_MOOD = "none";
const EMPTY: Picks = {
  swaps: {},
  levels: {},
  scenes: {},
  heard: {},
  notes: {},
  moods: {},
  requests: {},
};

/* ---------- the store, kept in localStorage ---------- */

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: Picks = EMPTY;

function read(): Picks {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cached;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    cached = raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Picks>) } : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function write(next: Picks) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage blocked: keep the picks in memory for this visit
    cachedRaw = JSON.stringify(next);
    cached = next;
  }
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

function usePicks() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

function set<K extends keyof Picks>(
  part: K,
  key: string,
  value: Picks[K][string] | undefined,
) {
  const all = read();
  const next = { ...all[part] } as Record<string, unknown>;
  if (value === undefined) delete next[key];
  else next[key] = value;
  write({ ...all, [part]: next });
}

/* ---------- one player for the page ---------- */

/** The leveller's reach, in dB against the levelled file. */
const DB_MIN = -18;
const DB_MAX = 6;
const DB_STEP = 0.5;
/** dB from a gain and back. */
const toDb = (gain: number) =>
  Math.round((20 * Math.log10(gain)) / DB_STEP) * DB_STEP;
const toGain = (db: number) => Math.round(10 ** (db / 20) * 100) / 100;
/** A piece's level now: Rob's, else its gain in beds.json. */
const levelOf = (clip: BoardClip, levels = read().levels) =>
  levels[clip.id] ?? toDb(clip.gain);
/** Music sits under the scene sound in the reader's mix (sound-mix.tsx:
 * music 0.7, sound 1), so it does here too. */
const LAYER = { music: 0.7, sound: 1 } as const;

let audio: HTMLAudioElement | null = null;
let ctx: AudioContext | null = null;
let amp: GainNode | null = null;
let playing: BoardClip | null = null;
const playListeners = new Set<() => void>();
const emitPlay = () => playListeners.forEach((l) => l());

/** How loud a piece plays here: as in the reader, with the leveller on top
 * (through Web Audio, so a piece can go above full). */
function loudness(clip: BoardClip) {
  return LAYER[clip.kind] * 10 ** (levelOf(clip) / 20);
}

function setLoudness() {
  if (!audio || !playing) return;
  const v = loudness(playing);
  if (amp) amp.gain.value = v;
  else audio.volume = Math.min(1, v);
}

function stop() {
  audio?.pause();
  playing = null;
  emitPlay();
}

function start(clip: BoardClip) {
  if (!audio) {
    audio = new Audio();
    try {
      ctx = new AudioContext();
      amp = ctx.createGain();
      ctx.createMediaElementSource(audio).connect(amp);
      amp.connect(ctx.destination);
    } catch {
      amp = null;
    }
  }
  void ctx?.resume();
  // Web Audio hears a file from another host only if it was asked for with CORS
  audio.crossOrigin = "anonymous";
  audio.src = mediaUrl(clip.src);
  audio.onended = () => {
    playing = null;
    emitPlay();
  };
  playing = clip;
  setLoudness();
  void audio.play().catch(() => {});
  emitPlay();
}

function toggle(clip: BoardClip) {
  if (playing?.id === clip.id) stop();
  else start(clip);
}

function usePlaying() {
  return useSyncExternalStore(
    (l) => {
      playListeners.add(l);
      return () => playListeners.delete(l);
    },
    () => playing?.id ?? null,
    () => null,
  );
}

function PlayButton({ clip }: { clip?: BoardClip }) {
  const now = usePlaying();
  if (!clip) return <span className="size-8" />;
  const on = now === clip.id;
  return (
    <button
      type="button"
      onClick={() => toggle(clip)}
      aria-label={`${on ? "Pause" : "Play"} ${clip.title}`}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full border",
        on
          ? "border-ink bg-ink text-page"
          : "border-rule-strong text-ink hover:bg-surface-sunken",
      )}
    >
      {on ? (
        <Pause aria-hidden className="size-3.5" />
      ) : (
        <Play aria-hidden className="size-3.5" />
      )}
    </button>
  );
}

/** A piece's level in dB, for Rob to set by ear: the same piece
 * everywhere, played at once at the new level if it is playing. */
function Leveller({ clip }: { clip?: BoardClip }) {
  const picks = usePicks();
  if (!clip) return null;
  const db = levelOf(clip, picks.levels);
  const moved = clip.id in picks.levels;
  const change = (next: number) => {
    const v = Math.min(
      DB_MAX,
      Math.max(DB_MIN, Math.round(next / DB_STEP) * DB_STEP),
    );
    set("levels", clip.id, v === toDb(clip.gain) ? undefined : v);
    setLoudness();
  };
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-md border font-ui text-xs tabular-nums",
        moved ? "border-ink" : "border-rule",
      )}
    >
      <button
        type="button"
        onClick={() => change(db - DB_STEP)}
        aria-label={`Quieter: ${clip.title}`}
        className="px-1.5 py-1 text-ink-muted hover:text-ink"
      >
        −
      </button>
      <input
        type="number"
        inputMode="decimal"
        step={DB_STEP}
        min={DB_MIN}
        max={DB_MAX}
        value={db}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v)) change(v);
        }}
        aria-label={`Level of ${clip.title} in dB`}
        data-tip={
          moved ? `Was ${toDb(clip.gain)} dB` : "dB against the levelled file"
        }
        className="w-12 [appearance:textfield] bg-transparent py-1 text-center text-ink focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <span className="pr-1 text-ink-muted">dB</span>
      <button
        type="button"
        onClick={() => change(db + DB_STEP)}
        aria-label={`Louder: ${clip.title}`}
        className="px-1.5 py-1 text-ink-muted hover:text-ink"
      >
        +
      </button>
    </span>
  );
}

/* ---------- the board ---------- */

const swapKey = (chapter: string, i: number) => `${chapter}#${i}`;

const useBook = () =>
  useSyncExternalStore(
    (l) => {
      window.addEventListener("hashchange", l);
      return () => window.removeEventListener("hashchange", l);
    },
    () => decodeURIComponent(window.location.hash.slice(1)),
    () => "",
  );

const BOX =
  "block w-full resize-y rounded-md border border-rule bg-page px-3 py-2 font-ui text-sm text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none";

export function SoundBedBoard({
  clips,
  moods,
  books,
  sceneKinds,
}: {
  clips: BoardClip[];
  moods: BoardMood[];
  books: BoardBook[];
  sceneKinds: BoardSceneKind[];
}) {
  const picks = usePicks();
  const hash = useBook();
  const byId = new Map(clips.map((c) => [c.id, c]));
  const book = books.find((b) => b.osis === hash) ?? books[0];
  const changedIn = (b: BoardBook) =>
    b.chapters.filter(
      (c) =>
        c.stretches.some((_, i) => swapKey(c.key, i) in picks.swaps) ||
        Object.keys(picks.scenes).some((k) => k.startsWith(`${c.key}@`)) ||
        picks.notes[c.key]?.trim() ||
        picks.heard[c.key] !== undefined,
    ).length;

  return (
    <>
      <section aria-labelledby="books-h" className="mb-14">
        <h2 id="books-h" className="font-reading text-2xl font-medium">
          Books
        </h2>
        <nav
          aria-label="Books"
          className="mt-4 flex flex-wrap gap-1.5 font-ui text-sm"
        >
          {books.map((b) => {
            const n = changedIn(b);
            const placed = b.chapters.some((c) => c.stretches.length > 0);
            return (
              <a
                key={b.osis}
                href={`#${b.osis}`}
                aria-current={b.osis === book.osis ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1",
                  b.osis === book.osis
                    ? "border-ink bg-ink text-page"
                    : "border-rule text-ink-muted hover:border-rule-strong hover:text-ink",
                  !placed && "border-dashed",
                )}
              >
                {b.name}
                {n > 0 && (
                  <span className="ml-1.5 tabular-nums opacity-80">· {n}</span>
                )}
              </a>
            );
          })}
        </nav>
        <BookPanel
          key={book.osis}
          book={book}
          byId={byId}
          clips={clips}
          moods={moods}
          sceneKinds={sceneKinds}
        />
      </section>

      <MoodPanel clips={clips} moods={moods} byId={byId} />

      <section aria-labelledby="ask-h" className="mt-16">
        <h2 id="ask-h" className="font-reading text-2xl font-medium">
          Ask for new pieces
        </h2>
        <p className="mt-1 max-w-3xl font-ui text-sm text-ink-muted">
          Anything missing across the whole Bible: a kind of music, a mood that
          is too thin, a scene sound we have no clip for (sheep, a market,
          battle). Requests for one book go in the box at the top of that book.
        </p>
        <textarea
          rows={3}
          value={picks.requests.all ?? ""}
          onChange={(e) => set("requests", "all", e.target.value || undefined)}
          placeholder="For example: a flock of sheep for the shepherd scenes; something warmer than ‘gentle’ for the letters"
          className={cn(BOX, "mt-3 max-w-3xl")}
        />
      </section>

      <ExportBar books={books} moods={moods} byId={byId} />
    </>
  );
}

function ClipOptions({
  kind,
  clips,
  moods,
}: {
  kind: "music" | "sound";
  clips: BoardClip[];
  moods: BoardMood[];
}) {
  if (kind === "sound")
    return clips
      .filter((c) => c.kind === "sound")
      .map((c) => (
        <option key={c.id} value={c.id}>
          {c.title} ({c.id})
        </option>
      ));
  return moods.map((m) => (
    <optgroup key={m.id} label={m.label}>
      {m.clips
        .map((id) => clips.find((c) => c.id === id))
        .filter((c): c is BoardClip => !!c)
        .map((c) => (
          <option key={c.id} value={c.id}>
            {c.title} ({c.id})
          </option>
        ))}
    </optgroup>
  ));
}

function BookPanel({
  book,
  byId,
  clips,
  moods,
  sceneKinds,
}: {
  book: BoardBook;
  byId: Map<string, BoardClip>;
  clips: BoardClip[];
  moods: BoardMood[];
  sceneKinds: BoardSceneKind[];
}) {
  const picks = usePicks();
  const scenes = useScenes(book.osis);
  const moodLabel = (id?: string) => moods.find((m) => m.id === id)?.label;
  return (
    <div className="mt-8">
      <h3 className="font-reading text-3xl font-medium">{book.name}</h3>
      <label className="mt-3 block max-w-3xl font-ui text-sm text-ink-muted">
        A request for the whole of {book.name} (a piece it needs, a mood that is
        wrong throughout)
        <textarea
          rows={2}
          value={picks.requests[book.osis] ?? ""}
          onChange={(e) =>
            set("requests", book.osis, e.target.value || undefined)
          }
          className={cn(BOX, "mt-1.5")}
        />
      </label>
      <ol className="mt-8 space-y-6">
        {book.chapters.map((ch) => {
          const heard = picks.heard[ch.key] ?? ch.heard;
          return (
            <li
              key={ch.key}
              id={ch.key.replace(" ", "-")}
              className="rounded-xl border border-rule bg-surface-raised p-4 shadow-raised sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="font-reading text-xl">
                  {book.name} {ch.key.split(" ")[1]}{" "}
                  <span className="font-ui text-sm text-ink-muted tabular-nums">
                    · {ch.verses} verses
                  </span>
                </h4>
                <label className="flex cursor-pointer items-center gap-2 font-ui text-sm">
                  <input
                    type="checkbox"
                    checked={heard}
                    onChange={(e) =>
                      set(
                        "heard",
                        ch.key,
                        e.target.checked === ch.heard
                          ? undefined
                          : e.target.checked,
                      )
                    }
                    className="accent-current"
                  />
                  Heard, keep
                </label>
              </div>
              {ch.stretches.length === 0 && (
                <p className="mt-3 font-ui text-sm text-ink-muted">
                  Nothing placed yet.
                </p>
              )}
              <ul className="mt-3 divide-y divide-rule">
                {ch.stretches.map((s, i) => {
                  const placed = byId.get(s.clip);
                  const kind = placed?.kind ?? "music";
                  const k = swapKey(ch.key, i);
                  const swapped = k in picks.swaps;
                  const now = swapped ? picks.swaps[k] : s.clip;
                  const clip = now ? byId.get(now) : undefined;
                  const Icon = kind === "music" ? Music : Waves;
                  return (
                    <li
                      key={k}
                      className="grid grid-cols-[4.5rem_1fr] items-center gap-x-3 gap-y-2 py-2.5 font-ui text-sm md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1.2fr)_auto]"
                    >
                      <span className="flex items-center gap-1.5 text-ink-muted tabular-nums">
                        <Icon aria-label={kind} className="size-3.5 shrink-0" />
                        {s.at}
                      </span>
                      <span className="min-w-0 truncate text-ink-muted">
                        {s.scene ?? ""}
                      </span>
                      <span className="col-span-2 flex min-w-0 items-center gap-2 md:col-span-1">
                        <PlayButton clip={clip} />
                        <select
                          aria-label={`${kind} for ${ch.key}:${s.at}`}
                          value={now}
                          onChange={(e) => {
                            const to = e.target.value;
                            set("swaps", k, to === s.clip ? undefined : to);
                            // hear the new pick at once
                            const next = to ? byId.get(to) : undefined;
                            if (next) start(next);
                            else if (playing?.id === now) stop();
                          }}
                          className="min-w-0 flex-1 rounded-md border border-rule bg-page px-2 py-1.5 text-ink focus:border-ink focus:outline-none"
                        >
                          {kind === "sound" && (
                            <option value="">No scene sound here</option>
                          )}
                          <ClipOptions
                            kind={kind}
                            clips={clips}
                            moods={moods}
                          />
                        </select>
                        <Leveller clip={clip} />
                      </span>
                      <span className="col-span-2 flex items-center gap-2 md:col-span-1">
                        {swapped ? (
                          <>
                            <span className="text-ink-muted">
                              was {placed?.title ?? s.clip}
                            </span>
                            <button
                              type="button"
                              onClick={() => set("swaps", k, undefined)}
                              className="text-ink-muted underline underline-offset-4 hover:text-ink"
                            >
                              Undo
                            </button>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rule-strong px-2 py-0.5 text-xs font-medium">
                            <Check
                              aria-hidden
                              className="size-3"
                              strokeWidth={3}
                            />
                            My pick
                            {kind === "music" && moodLabel(placed?.mood)
                              ? ` · ${moodLabel(placed?.mood)}`
                              : ""}
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <SceneRows
                chapter={ch.key}
                scenes={scenes === "loading" ? scenes : scenes?.[ch.key]}
                kinds={sceneKinds}
              />
              <label className="mt-3 block">
                <span className="sr-only">Note on {ch.key}</span>
                <textarea
                  rows={1}
                  value={picks.notes[ch.key] ?? ""}
                  onChange={(e) =>
                    set("notes", ch.key, e.target.value || undefined)
                  }
                  placeholder="A note (for example: add rain at 5-9; change the music at verse 12)"
                  className={BOX}
                />
              </label>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ---------- the painted scenes ---------- */

const kindOf = (band: string) => band.replace(/-\d+$/, "");
const sceneKey = (chapter: string, from: number) => `${chapter}@${from}`;
const WRONG = "";

/** One book's scenes, asked of the server when the book is opened. */
function useScenes(osis: string) {
  const [got, setGot] = useState<{
    osis: string;
    scenes: Record<string, BoardScene[]> | null;
  }>({ osis: "", scenes: null });
  useEffect(() => {
    let live = true;
    fetch(
      `/tfl/design-system/sound-beds/scenes?book=${encodeURIComponent(osis)}`,
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((scenes: Record<string, BoardScene[]> | null) => {
        if (live) setGot({ osis, scenes: scenes ?? {} });
      })
      .catch(() => live && setGot({ osis, scenes: {} }));
    return () => {
      live = false;
    };
  }, [osis]);
  return got.osis === osis ? got.scenes : ("loading" as const);
}

function SceneRows({
  chapter,
  scenes,
  kinds,
}: {
  chapter: string;
  scenes: BoardScene[] | "loading" | undefined;
  kinds: BoardSceneKind[];
}) {
  const picks = usePicks();
  const groups = [...new Set(kinds.map((k) => k.group))];
  const label = (id: string) => kinds.find((k) => k.id === id)?.label ?? id;
  return (
    <div className="mt-4 border-t border-rule pt-3">
      <p className="font-ui text-xs font-medium tracking-wide text-ink-muted uppercase">
        Scene at the foot of the page
      </p>
      {scenes === "loading" ? (
        <p className="mt-2 font-ui text-sm text-ink-muted">
          Working out the scenes…
        </p>
      ) : !scenes?.length ? (
        <p className="mt-2 font-ui text-sm text-ink-muted">No scene.</p>
      ) : (
        <ul className="mt-2 divide-y divide-rule">
          {scenes.map((sc) => {
            const k = sceneKey(chapter, sc.from);
            const was = kindOf(sc.band);
            const changed = k in picks.scenes;
            const now = changed ? picks.scenes[k].to : was;
            const at = sc.from === sc.to ? `${sc.from}` : `${sc.from}-${sc.to}`;
            return (
              <li
                key={k}
                className="grid grid-cols-[4.5rem_1fr] items-center gap-x-3 gap-y-2 py-2.5 font-ui text-sm md:grid-cols-[4.5rem_8rem_minmax(0,1.2fr)_auto]"
              >
                <span className="text-ink-muted tabular-nums">{at}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mediaUrl(
                    `/art/atlas/band-${now && now !== was ? `${now}-1` : sc.band}.webp`,
                  )}
                  alt={label(now || was)}
                  loading="lazy"
                  className={cn(
                    "h-12 w-32 rounded object-cover",
                    now === WRONG && "opacity-40 grayscale",
                  )}
                />
                <select
                  aria-label={`Scene for ${chapter}:${at}`}
                  value={now}
                  onChange={(e) =>
                    set(
                      "scenes",
                      k,
                      e.target.value === was
                        ? undefined
                        : { to: e.target.value, was, at, hand: sc.hand },
                    )
                  }
                  className={cn(
                    "col-span-2 min-w-0 rounded-md border bg-page px-2 py-1.5 text-ink focus:border-ink focus:outline-none md:col-span-1",
                    changed ? "border-ink" : "border-rule",
                  )}
                >
                  <option value={WRONG}>Wrong: pick another for me</option>
                  {groups.map((g) => (
                    <optgroup key={g} label={g}>
                      {kinds
                        .filter((x) => x.group === g)
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.label}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
                <span className="col-span-2 flex items-center gap-2 md:col-span-1">
                  {changed ? (
                    <>
                      <span className="text-ink-muted">was {label(was)}</span>
                      <button
                        type="button"
                        onClick={() => set("scenes", k, undefined)}
                        className="text-ink-muted underline underline-offset-4 hover:text-ink"
                      >
                        Undo
                      </button>
                    </>
                  ) : (
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-xs",
                        sc.hand
                          ? "border-rule-strong font-medium"
                          : "border-rule text-ink-muted",
                      )}
                      data-tip={
                        sc.hand
                          ? "Picked by hand: worth a look"
                          : "From the place the verses name"
                      }
                    >
                      {sc.hand ? "Set by hand" : "From the place"}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function MoodPanel({
  clips,
  moods,
  byId,
}: {
  clips: BoardClip[];
  moods: BoardMood[];
  byId: Map<string, BoardClip>;
}) {
  const picks = usePicks();
  const [open, setOpen] = useState(true);
  return (
    <section aria-labelledby="moods-h" className="mt-16">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="moods-h" className="font-reading text-2xl font-medium">
          Moods and levels
        </h2>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="font-ui text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
        >
          {open ? "Hide" : "Show"}
        </button>
      </div>
      <p className="mt-1 max-w-3xl font-ui text-sm text-ink-muted">
        When a piece has played long enough, the reader fades to the next piece
        in its mood. Move a piece to the mood it belongs in, or take it out of
        rotation. The scene sounds are listed last, to hear on their own. Each
        piece has a level in dB against its levelled file (every file sits at
        -16 LUFS; 0 dB plays it as it is): turn a piece up or down by ear and it
        changes everywhere it plays. Music plays a little under the scene
        sounds, as in the reader.
      </p>
      {open && (
        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {moods.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-rule bg-surface-raised p-4 shadow-raised"
            >
              <h3 className="font-reading text-lg">{m.label}</h3>
              <ul className="mt-2 space-y-2">
                {m.clips.map((id) => {
                  const c = byId.get(id);
                  if (!c) return null;
                  const moved = picks.moods[id];
                  return (
                    <li
                      key={id}
                      className="flex items-center gap-2 font-ui text-sm"
                    >
                      <PlayButton clip={c} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{c.title}</span>
                        <span className="block truncate text-xs text-ink-muted">
                          {id} · {c.credit}
                        </span>
                      </span>
                      <Leveller clip={c} />
                      <select
                        aria-label={`Mood for ${c.title}`}
                        value={moved ?? m.id}
                        onChange={(e) =>
                          set(
                            "moods",
                            id,
                            e.target.value === m.id
                              ? undefined
                              : e.target.value,
                          )
                        }
                        className={cn(
                          "w-36 rounded-md border bg-page px-2 py-1 text-ink focus:border-ink focus:outline-none",
                          moved ? "border-ink" : "border-rule",
                        )}
                      >
                        {moods.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.label}
                          </option>
                        ))}
                        <option value={NO_MOOD}>Out of rotation</option>
                      </select>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <div className="rounded-xl border border-rule bg-surface-raised p-4 shadow-raised">
            <h3 className="font-reading text-lg">Scene sounds</h3>
            <ul className="mt-2 space-y-2">
              {clips
                .filter((c) => c.kind === "sound")
                .map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center gap-2 font-ui text-sm"
                  >
                    <PlayButton clip={c} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{c.title}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {c.id} · {c.credit}
                      </span>
                    </span>
                    <Leveller clip={c} />
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------- the export ---------- */

function exportJson(
  picks: Picks,
  books: BoardBook[],
  moods: BoardMood[],
  byId: Map<string, BoardClip>,
) {
  const changes: Array<{
    chapter: string;
    at: string;
    layer: "music" | "sound";
    from: string;
    to: string | null;
  }> = [];
  const heard: string[] = [];
  const unheard: string[] = [];
  for (const b of books)
    for (const c of b.chapters) {
      c.stretches.forEach((s, i) => {
        const k = swapKey(c.key, i);
        if (k in picks.swaps)
          changes.push({
            chapter: c.key,
            at: s.at,
            layer: byId.get(s.clip)?.kind ?? "music",
            from: s.clip,
            to: picks.swaps[k] || null,
          });
      });
      const h = picks.heard[c.key];
      if (h === true) heard.push(c.key);
      if (h === false) unheard.push(c.key);
    }
  const moodOf = (id: string) => moods.find((m) => m.clips.includes(id))?.id;
  const levels = Object.entries(picks.levels).flatMap(([clip, db]) => {
    const c = byId.get(clip);
    return c ? [{ clip, from: toDb(c.gain), to: db, gain: toGain(db) }] : [];
  });
  return {
    page: "/tfl/design-system/sound-beds",
    exported: new Date().toISOString(),
    changes,
    heard,
    unheard,
    notes: Object.fromEntries(
      Object.entries(picks.notes)
        .map(([k, v]) => [k, v.trim()] as const)
        .filter(([, v]) => v),
    ),
    levels,
    scenes: Object.entries(picks.scenes).map(([k, v]) => ({
      chapter: k.split("@")[0],
      at: v.at,
      from: v.was,
      to: v.to || null,
      setByHand: v.hand,
    })),
    moods: Object.entries(picks.moods).map(([clip, to]) => ({
      clip,
      from: moodOf(clip) ?? null,
      to: to === NO_MOOD ? null : to,
    })),
    requests: Object.fromEntries(
      Object.entries(picks.requests)
        .map(([k, v]) => [k, v.trim()] as const)
        .filter(([, v]) => v),
    ),
  };
}

function ExportBar({
  books,
  moods,
  byId,
}: {
  books: BoardBook[];
  moods: BoardMood[];
  byId: Map<string, BoardClip>;
}) {
  const picks = usePicks();
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const json = () =>
    JSON.stringify(exportJson(read(), books, moods, byId), null, 2);
  const swaps = Object.keys(picks.swaps).length;
  const heard = Object.values(picks.heard).filter(Boolean).length;
  const notes = Object.values(picks.notes).filter((v) => v.trim()).length;
  const moved = Object.keys(picks.moods).length;
  const levelled = Object.keys(picks.levels).length;
  const sceneChanges = Object.keys(picks.scenes).length;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setOpen(true);
    }
  };

  const download = () => {
    const url = URL.createObjectURL(
      new Blob([json()], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "sound-bed-picks.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const button =
    "inline-flex items-center gap-1.5 rounded-full border border-rule-strong px-3 py-1.5 font-ui text-sm text-ink hover:bg-surface-sunken";

  return (
    <div className="fixed right-4 bottom-4 z-50 w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-rule bg-surface-raised p-4 shadow-lift">
      <div className="flex items-center justify-between gap-3">
        <p className="font-ui text-sm tabular-nums">
          <span className="font-semibold">{swaps}</span>{" "}
          <span className="text-ink-muted">swaps ·</span>{" "}
          <span className="font-semibold">{heard}</span>{" "}
          <span className="text-ink-muted">heard ·</span>{" "}
          <span className="font-semibold">{notes}</span>{" "}
          <span className="text-ink-muted">notes ·</span>{" "}
          <span className="font-semibold">{moved}</span>{" "}
          <span className="text-ink-muted">moved ·</span>{" "}
          <span className="font-semibold">{levelled}</span>{" "}
          <span className="text-ink-muted">levels ·</span>{" "}
          <span className="font-semibold">{sceneChanges}</span>{" "}
          <span className="text-ink-muted">scenes</span>
        </p>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="shrink-0 font-ui text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
        >
          {open ? "Hide JSON" : "Show JSON"}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={copy} className={button}>
          {copied ? (
            <Check aria-hidden className="size-4" />
          ) : (
            <Copy aria-hidden className="size-4" />
          )}
          {copied ? "Copied" : "Copy JSON"}
        </button>
        <button type="button" onClick={download} className={button}>
          <Download aria-hidden className="size-4" />
          Download
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Clear every change and note on this page?"))
              write(EMPTY);
          }}
          className={cn(button, "text-ink-muted")}
        >
          <RotateCcw aria-hidden className="size-4" />
          Clear
        </button>
      </div>
      {open && (
        <pre className="mt-3 max-h-64 overflow-auto rounded-md bg-surface-sunken p-3 font-mono text-xs">
          {json()}
        </pre>
      )}
    </div>
  );
}
