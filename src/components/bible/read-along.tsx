"use client";
/**
 * Listen to the chapter and read along (Rob, 2026-12-07: "the context could
 * update as the person reads and we could highlight the words being read";
 * "a speaker bubble for dialogue ... at the bottom left").
 *
 * Bob Souer's public-domain reading of the BSB streams from openbible.com;
 * the timings (src/lib/content/chapter-audio.ts) say when each word is
 * spoken. While it plays, the word being read is lit (the CSS Custom
 * Highlight API, so the chapter's markup is untouched), the text follows the
 * voice unless the reader has just scrolled, the panel marks who and what
 * belongs to the verse, and whoever is speaking shows at the bottom left.
 * Tapping a verse number plays from that verse.
 */
import {
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sun,
  Volume2,
  X,
} from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Portrait } from "@/components/myrtle/portrait";
import { cn } from "@/lib/cn";
import type { ChapterAudio } from "@/lib/content/chapter-audio";
import type { Speaker } from "@/lib/content/bible-chapter";
import type { VerseSpeech } from "@/lib/speech-tags";
import { readTranslation, subscribeTranslation } from "@/lib/translation";

type Word = { v: number; from: number; to: number; start: number; end: number };

const SPEEDS = [1, 1.25, 1.5, 0.85];
/** Text inside a verse that is not the verse's words. */
const NOT_TEXT =
  'sup, svg, [popover], [aria-hidden="true"], [role="tooltip"], .sr-only';

/** The DOM range of [from, to) in a verse's words. */
function rangeIn(el: HTMLElement, from: number, to: number) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      const skip = n.parentElement?.closest(NOT_TEXT);
      return skip && el.contains(skip)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT;
    },
  });
  const range = document.createRange();
  let at = 0;
  let started = false;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const len = n.textContent?.length ?? 0;
    if (!started && from < at + len) {
      range.setStart(n, from - at);
      started = true;
    }
    if (started && to <= at + len) {
      range.setEnd(n, to - at);
      return range;
    }
    at += len;
  }
  return undefined;
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** The last word begun by `t`. */
function wordAt(words: Word[], t: number) {
  let lo = 0;
  let hi = words.length - 1;
  if (!words.length || t < words[0].start) return -1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (words[mid].start <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

export function ReadAlong({
  audio,
  speech,
  speakers,
  prefix,
}: {
  audio: ChapterAudio;
  /** Each verse's spoken ranges, innermost first (as the text sets them). */
  speech: Record<number, VerseSpeech[]>;
  speakers: Record<string, Speaker>;
  /** The verse ids' prefix: `${prefix}-v${n}`. */
  prefix: string;
}) {
  const player = useRef<HTMLAudioElement>(null);
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [voice, setVoice] = useState<(Speaker & { key: string }) | undefined>();
  const words = useRef<Word[]>([]);
  if (!words.current.length)
    words.current = audio.verses.flatMap((v) =>
      v.words.map(([from, to, start, end]) => ({
        v: v.v,
        from,
        to,
        start,
        end,
      })),
    );
  const shown = useRef({ word: -2, verse: -1 });
  /** Until when the reader's own scrolling holds the text still. */
  const handsOff = useRef(0);

  const lit = (name: string, range?: Range) => {
    if (!("highlights" in CSS)) return;
    if (range) CSS.highlights.set(name, new Highlight(range));
    else CSS.highlights.delete(name);
  };

  function follow(v: number) {
    for (const el of document.querySelectorAll(".now-verse[data-now]"))
      el.removeAttribute("data-now");
    if (v < 0) return;
    const rows = document.querySelectorAll<HTMLElement>(
      `.now-verse[data-verses~="${v}"]`,
    );
    for (const el of rows) el.setAttribute("data-now", "");
    const first = [...rows].find((el) => el.offsetParent);
    first?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function speakerAt(w: Word | undefined) {
    if (!w) return undefined;
    const s = speech[w.v]?.find((r) => w.from >= r.start && w.from < r.end);
    if (!s) return undefined;
    const known = s.who ? speakers[s.who] : undefined;
    // a label ("the crowd", "Jesus' mother") names them better in the moment
    const name = s.speaker ?? known?.name;
    if (!name) return undefined;
    return {
      key: `${s.who ?? ""}|${name}`,
      name,
      kind: known?.kind ?? "person",
      ...(known?.portrait && { portrait: known.portrait }),
      ...((s.divine || known?.divine) && { divine: true }),
    };
  }

  const tick = useEffectEvent(() => {
    const el = player.current;
    if (!el) return;
    const t = el.currentTime * 1000;
    setNow(t);
    const i = wordAt(words.current, t);
    if (i === shown.current.word) return;
    shown.current.word = i;
    const w = words.current[i];
    const verseEl = w && document.getElementById(`${prefix}-v${w.v}`);
    const range = verseEl ? rangeIn(verseEl, w.from, w.to) : undefined;
    lit("read-word", range);
    const next = speakerAt(w);
    setVoice((was) => (was?.key === next?.key ? was : next));
    if (w && w.v !== shown.current.verse) {
      shown.current.verse = w.v;
      const words = audio.verses.find((x) => x.v === w.v)?.words;
      lit(
        "read-verse",
        verseEl && words?.length
          ? rangeIn(verseEl, words[0][0], words.at(-1)![1])
          : undefined,
      );
      follow(w.v);
    }
    // keep the voice in view, unless the reader is looking elsewhere
    if (range && Date.now() > handsOff.current) {
      const r = range.getBoundingClientRect();
      if (r.top < 96 || r.bottom > window.innerHeight - 160)
        window.scrollBy({
          top: r.top - window.innerHeight * 0.35,
          behavior: "smooth",
        });
    }
  });

  useEffect(() => {
    if (!playing) return;
    let id = requestAnimationFrame(function loop() {
      tick();
      id = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(id);
  }, [playing]);

  // the reader's own scrolling (wheel, touch, keys) wins for a few seconds
  useEffect(() => {
    if (!open) return;
    const hold = () => (handsOff.current = Date.now() + 5000);
    const opts = { passive: true } as const;
    window.addEventListener("wheel", hold, opts);
    window.addEventListener("touchmove", hold, opts);
    window.addEventListener("keydown", hold);
    return () => {
      window.removeEventListener("wheel", hold);
      window.removeEventListener("touchmove", hold);
      window.removeEventListener("keydown", hold);
    };
  }, [open]);

  // the lock screen, headphones and media keys
  const media = useEffectEvent((action: MediaSessionAction, at?: number) => {
    if (action === "play") start();
    else if (action === "pause") player.current?.pause();
    else if (action === "previoustrack") step(-1);
    else if (action === "nexttrack") step(1);
    else if (action === "seekto" && at !== undefined) seek(at * 1000);
  });
  useEffect(() => {
    if (!open || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: document.title.split(" · ")[0],
      artist: audio.narrator,
      album: "Berean Standard Bible",
    });
    const actions: MediaSessionAction[] = [
      "play",
      "pause",
      "previoustrack",
      "nexttrack",
      "seekto",
    ];
    for (const a of actions)
      session.setActionHandler(a, (d) => media(a, d.seekTime));
    return () => {
      for (const a of actions) session.setActionHandler(a, null);
      session.metadata = null;
    };
  }, [open, audio.narrator]);

  // a verse number plays from that verse
  const onVerseNumber = useEffectEvent((e: MouseEvent) => {
    const sup = (e.target as Element).closest?.("sup");
    const v = sup?.parentElement?.id.match(new RegExp(`^${prefix}-v(\\d+)$`));
    if (!v) return;
    const verse = audio.verses.find((x) => x.v === Number(v[1]));
    if (verse) seek(verse.start);
  });
  useEffect(() => {
    if (!open) return;
    document.addEventListener("click", onVerseNumber);
    return () => document.removeEventListener("click", onVerseNumber);
  }, [open]);

  // the reading is the BSB's: switching to the KJV pauses it
  useEffect(
    () =>
      subscribeTranslation(() => {
        if (readTranslation() === "KJV") player.current?.pause();
      }),
    [],
  );

  // leave the page as it was
  useEffect(
    () => () => {
      lit("read-word");
      lit("read-verse");
      follow(-1);
    },
    [],
  );

  function seek(ms: number) {
    const el = player.current;
    if (!el) return;
    el.currentTime = ms / 1000;
    handsOff.current = 0;
    shown.current.word = -2;
    // playing, the next frame shows it
    if (el.paused) void el.play().catch(() => setFailed(true));
  }

  function start() {
    setOpen(true);
    setFailed(false);
    void player.current?.play().catch(() => setFailed(true));
  }

  function close() {
    player.current?.pause();
    setOpen(false);
    setVoice(undefined);
    lit("read-word");
    lit("read-verse");
    follow(-1);
    shown.current = { word: -2, verse: -1 };
  }

  /** The verse after (+1) or before (-1) the one being read. */
  function step(by: 1 | -1) {
    const t = now;
    const i = audio.verses.findLastIndex((v) => v.start <= t + 1);
    const here = audio.verses[i];
    // back: to the start of this verse, or the one before if just begun
    const to =
      by === 1
        ? audio.verses[i + 1]
        : here && t - here.start > 2000
          ? here
          : audio.verses[Math.max(0, i - 1)];
    if (to) seek(to.start);
  }

  function nextSpeed() {
    const s = (speed + 1) % SPEEDS.length;
    setSpeed(s);
    if (player.current) player.current.playbackRate = SPEEDS[s];
  }

  const minutes = Math.max(1, Math.round(audio.duration / 60000));
  return (
    <>
      <audio
        ref={player}
        src={audio.src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setVoice(undefined);
        }}
        onError={() => setFailed(true)}
      />
      {!open && (
        <button
          type="button"
          onClick={start}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-rule bg-surface-raised py-1.5 pr-4 pl-3 type-ui-label text-ink hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-focus"
        >
          <Volume2 aria-hidden className="size-4" />
          Listen and read along
          <span className="text-ink-muted">{minutes} min</span>
        </button>
      )}
      {open && (
        <div
          role="region"
          aria-label="Chapter reading"
          className="fixed inset-x-0 bottom-14 z-40 flex justify-center px-3 pointer-events-none"
        >
          <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-rule bg-surface-raised/95 py-1 pr-1.5 pl-1.5 font-ui shadow-raised backdrop-blur-sm">
            <IconButton label="Back a verse" onClick={() => step(-1)}>
              <SkipBack className="size-4" />
            </IconButton>
            <IconButton
              label={playing ? "Pause" : "Play"}
              onClick={() => (playing ? player.current?.pause() : start())}
              strong
            >
              {playing ? (
                <Pause className="size-4" />
              ) : (
                <Play className="size-4" />
              )}
            </IconButton>
            <IconButton label="Next verse" onClick={() => step(1)}>
              <SkipForward className="size-4" />
            </IconButton>
            {failed ? (
              <span className="px-2 type-ui-caption text-ink-muted">
                The reading did not load.
              </span>
            ) : (
              <label className="flex items-center gap-2 px-2 type-ui-caption text-ink-muted tabular-nums">
                <span className="hidden sm:inline">{clock(now)}</span>
                <input
                  type="range"
                  min={0}
                  max={audio.duration}
                  step={1000}
                  value={Math.min(now, audio.duration)}
                  onChange={(e) => {
                    const ms = Number(e.target.value);
                    setNow(ms);
                    seek(ms);
                  }}
                  aria-label="Where in the chapter"
                  aria-valuetext={`${clock(now)} of ${clock(audio.duration)}`}
                  className="h-1 w-24 cursor-pointer accent-(--speech) sm:w-40"
                />
                <span>{clock(audio.duration)}</span>
              </label>
            )}
            <button
              type="button"
              onClick={nextSpeed}
              aria-label={`Speed ${SPEEDS[speed]}×; change`}
              className="min-w-11 rounded-full px-2 py-1.5 type-ui-caption text-ink-muted tabular-nums hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
            >
              {SPEEDS[speed]}×
            </button>
            <IconButton label="Stop listening" onClick={close}>
              <X className="size-4" />
            </IconButton>
          </div>
        </div>
      )}
      {open && voice && (
        <div
          aria-live="polite"
          className="fixed bottom-28 left-3 z-40 flex max-w-[60vw] items-center gap-2.5 rounded-full border border-rule bg-surface-raised/95 py-1 pr-4 pl-1 font-ui shadow-raised backdrop-blur-sm md:bottom-16 md:left-5"
        >
          <span
            className={cn(
              "rounded-full",
              voice.divine && "ring-2 ring-(--speech) ring-offset-1",
            )}
          >
            {voice.key.startsWith("lord|") ? (
              // no picture of God: a plain gilt mark
              <span
                aria-hidden
                className="grid size-9 place-items-center rounded-full bg-surface-sunken text-(--speech)"
              >
                <Sun className="size-4" />
              </span>
            ) : (
              <Portrait
                id={voice.portrait ?? ""}
                alt=""
                size={36}
                kind={voice.kind}
                variant="bust"
              />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-[0.6875rem] tracking-[0.12em] text-ink-muted uppercase">
              Speaking
            </span>
            <span
              className={cn(
                "block truncate font-reading text-base leading-tight",
                voice.divine && "text-(--speech)",
              )}
            >
              {voice.name}
            </span>
          </span>
        </div>
      )}
      {open && (
        <p className="mb-5 type-ui-caption text-ink-muted">
          Read by {audio.narrator} (public domain), from openbible.com. Tap a
          verse number to hear it.
        </p>
      )}
    </>
  );
}

function IconButton({
  label,
  onClick,
  strong,
  children,
}: {
  label: string;
  onClick: () => void;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "grid size-9 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-focus",
        strong
          ? "bg-ink text-page hover:bg-ink/85"
          : "text-ink-muted hover:bg-ink/5 hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}
