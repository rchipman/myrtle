"use client";
/**
 * The sounds page's player (/sounds): one clip at a time, each heard on its
 * own, and the music one piece after another for anyone who wants it on
 * while they read or work (Rob, 2026-12-08: "we could support a site wide
 * music station as well ... no idea if anyone would want that"). The
 * station lives on this page only for now; it stops when you leave.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ListMusic, Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import type { BedKind } from "@/components/bible/sound-bed";

export type LibraryClip = {
  id: string;
  kind: BedKind;
  src: string;
  title: string;
  credit: string;
  year?: number;
  /** The mood playlist it belongs to (data/audio/moods.json). */
  mood?: string;
  license: string;
  sourceUrl: string;
  /** Where it plays. */
  chapters: Array<{ label: string; href: string }>;
  /** Rob has heard it in place and kept it (approved in data/audio/beds.json). */
  selected: boolean;
};

/** The clips are levelled loud enough to sit under a voice; alone, a touch softer. */
const VOLUME = 0.8;

export function SoundLibrary({
  music,
  sound,
}: {
  music: LibraryClip[];
  sound: LibraryClip[];
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [now, setNow] = useState<string>();
  const [paused, setPaused] = useState(true);
  const [station, setStation] = useState(false);
  const [progress, setProgress] = useState(0);
  const all = [...music, ...sound];

  function start(clip: LibraryClip, onStation: boolean) {
    const el = (audio.current ??= new Audio());
    el.volume = VOLUME;
    el.src = clip.src;
    el.currentTime = 0;
    void el.play().catch(() => {});
    setNow(clip.id);
    setStation(onStation);
  }

  function toggle(clip: LibraryClip) {
    const el = audio.current;
    if (now === clip.id && el) {
      if (el.paused) void el.play().catch(() => {});
      else el.pause();
      return;
    }
    start(clip, false);
  }

  function toggleStation() {
    const el = audio.current;
    if (station && el) {
      if (el.paused) void el.play().catch(() => {});
      else el.pause();
      return;
    }
    const playingMusic = music.findIndex((c) => c.id === now);
    start(music[playingMusic >= 0 ? playingMusic : 0], true);
  }

  // follow the element: playing or not, how far, and what comes next
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    const sync = () => {
      setPaused(el.paused);
      setProgress(el.duration ? el.currentTime / el.duration : 0);
    };
    const ended = () => {
      if (!station) return sync();
      const i = music.findIndex((c) => c.id === now);
      start(music[(i + 1) % music.length], true);
    };
    for (const e of ["play", "pause", "timeupdate"])
      el.addEventListener(e, sync);
    el.addEventListener("ended", ended);
    return () => {
      for (const e of ["play", "pause", "timeupdate"])
        el.removeEventListener(e, sync);
      el.removeEventListener("ended", ended);
    };
  }, [now, station, music]);

  // leaving the page stops the sound
  useEffect(() => () => audio.current?.pause(), []);

  const playing = all.find((c) => c.id === now);
  const stationOn = station && !paused;

  return (
    <div className="space-y-12">
      {music.length > 1 && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-rule bg-surface-raised p-4 font-ui">
          <button
            type="button"
            onClick={toggleStation}
            aria-pressed={stationOn}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-on-ink hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {stationOn ? (
              <Pause aria-hidden className="size-4" />
            ) : (
              <ListMusic aria-hidden className="size-4" />
            )}
            {stationOn ? "Pause the music" : "Play all the music"}
          </button>
          <p className="min-w-0 flex-1 text-sm text-ink-muted">
            {station && playing ? (
              <>
                Now: <span className="text-ink">{playing.title}</span>,{" "}
                {playing.credit}. One piece after another while this page is
                open.
              </>
            ) : (
              `All ${music.length} pieces, one after another, while this page is open.`
            )}
          </p>
        </div>
      )}

      <Shelf
        id="music"
        title="Music"
        blurb="Pieces that set the mood of a stretch of the story."
        clips={music}
        now={now}
        paused={paused}
        progress={progress}
        onToggle={toggle}
      />
      <Shelf
        id="scene"
        title="The sound of the scene"
        blurb="Field recordings of the places and moments the story moves through."
        clips={sound}
        now={now}
        paused={paused}
        progress={progress}
        onToggle={toggle}
      />
    </div>
  );
}

function Shelf({
  id,
  title,
  blurb,
  clips,
  now,
  paused,
  progress,
  onToggle,
}: {
  id: string;
  title: string;
  blurb: string;
  clips: LibraryClip[];
  now?: string;
  paused: boolean;
  progress: number;
  onToggle: (c: LibraryClip) => void;
}) {
  if (!clips.length) return null;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="font-reading text-2xl font-medium">
        {title}
      </h2>
      <p className="mt-2 font-ui text-sm text-ink-muted">{blurb}</p>
      {GROUPS.map((g) => {
        const group = clips.filter((c) => c.selected === g.selected);
        if (!group.length) return null;
        return (
          <div key={g.title} className="mt-6">
            <h3 className="font-ui text-xs font-medium tracking-wide text-ink-muted uppercase">
              {g.title} <span className="font-normal">· {group.length}</span>
            </h3>
            <p className="mt-1 font-ui text-sm text-ink-muted">{g.blurb}</p>
            <ClipList
              clips={group}
              now={now}
              paused={paused}
              progress={progress}
              onToggle={onToggle}
            />
          </div>
        );
      })}
    </section>
  );
}

/** Kept clips first; drafts are still waiting to be heard in place. */
const GROUPS = [
  {
    selected: true,
    title: "Selected",
    blurb: "Heard in place and kept.",
  },
  {
    selected: false,
    title: "Draft",
    blurb: "Chosen to fit the chapter, not yet heard in place.",
  },
];

function ClipList({
  clips,
  now,
  paused,
  progress,
  onToggle,
}: {
  clips: LibraryClip[];
  now?: string;
  paused: boolean;
  progress: number;
  onToggle: (c: LibraryClip) => void;
}) {
  return (
    <ul className="mt-3 divide-y divide-rule border-y border-rule">
      {clips.map((c) => {
        const current = now === c.id;
        const on = current && !paused;
        return (
          <li key={c.id} className="flex items-start gap-4 py-4">
            <button
              type="button"
              onClick={() => onToggle(c)}
              aria-pressed={on}
              aria-label={`${on ? "Pause" : "Play"} ${c.title}`}
              className={cn(
                "mt-0.5 grid size-10 shrink-0 place-items-center rounded-full border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
                on
                  ? "border-ink bg-ink text-on-ink"
                  : "border-rule-strong text-ink hover:bg-ink/5",
              )}
            >
              {on ? (
                <Pause aria-hidden className="size-4" />
              ) : (
                <Play aria-hidden className="size-4 translate-x-px" />
              )}
            </button>
            <div className="min-w-0 flex-1 font-ui">
              <p className="font-reading text-lg leading-snug">{c.title}</p>
              {c.mood ? (
                <p className="text-xs tracking-wide text-ink-muted uppercase">
                  {c.mood}
                </p>
              ) : null}
              <p className="text-sm text-ink-muted">
                {c.credit}
                {c.year ? `, ${c.year}` : ""} ·{" "}
                <a
                  href={c.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-rule-strong underline-offset-2 hover:text-ink"
                >
                  {c.license}
                </a>
              </p>
              {c.chapters.length > 0 && (
                <p className="mt-1 text-sm text-ink-muted">
                  Heard in{" "}
                  {c.chapters.map((ch, i) => (
                    <span key={ch.href}>
                      {i > 0 && ", "}
                      <Link
                        href={ch.href}
                        className="text-ink underline decoration-rule-strong underline-offset-2 hover:decoration-ink"
                      >
                        {ch.label}
                      </Link>
                    </span>
                  ))}
                </p>
              )}
              {current && (
                <div
                  aria-hidden
                  className="mt-2 h-0.5 overflow-hidden rounded-full bg-rule"
                >
                  <div
                    className="h-full bg-ink transition-[width] duration-300 ease-linear"
                    style={{ width: `${progress * 100}%` }}
                  />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
