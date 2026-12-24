"use client";
/**
 * The mini reader (src/lib/mini-reader.ts): the Bible read aloud while you
 * look around the rest of the site. Leaving a chapter while it is read hands
 * the reading here; it carries on from the same word, docked at the bottom
 * of the page, and opens into the chapter's text with the verse being read
 * lit. Coming back to the chapter takes the reading back. With autoplay on
 * it goes on to the next chapter, as the chapter page does.
 */
import { SkVerses } from "@/components/myrtle/skeleton";
import Link from "@/components/myrtle/link";
import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  BookOpenText,
  ChevronDown,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Segmented } from "@/components/myrtle/segmented";
import { autoplayOn } from "@/lib/chapter-finish";
import { useTimeSpent } from "@/lib/progress/hooks";
import { hardNotesOn } from "@/lib/prefs";
import {
  DARK_UNTIL,
  MINI_CLAIM,
  MINI_HANDOFF,
  MINI_ERA,
  MINI_PLACES,
  MINI_START,
  MINI_STOP,
  type MiniChapter,
  type MiniClaim,
  type MiniContext,
  type MiniVoices,
  type MiniHandoff,
  mapFollowOn,
  MINI_SCENE,
  type MiniScene,
  setMapFollow,
} from "@/lib/mini-reader";
import { startedListening } from "@/lib/listen-tour";
import {
  applyTranslation,
  readTranslation,
  subscribeTranslation,
} from "@/lib/translation";
import { SoundMix, type Mix } from "./sound-mix";
import * as soundCtl from "@/lib/sound/controller";
import { useSoundBed } from "./sound-bed";
import { readNarrator } from "@/lib/narrator-pref";
import { AtlasPops } from "./atlas-pops";
import { MiniContextPanel } from "./mini-context";
import { buttonClass } from "@/components/myrtle/button";
import { PANEL_FLOATING } from "@/lib/ui";
import { ProgressBar } from "@/components/myrtle/progress-bar";
import { mediaUrl } from "@/lib/media";
import { levelReading, readingAudio } from "@/lib/sound/reader-level";

type Piece = { src: string; start: number; end: number; at: number };

function piecesOf(c: MiniChapter): Piece[] {
  const a = c.audio;
  const from = a.start ?? 0;
  const to = a.end ?? a.duration;
  return a.pieces ?? [{ src: a.src, start: from, end: to, at: from }];
}

async function fetchChapter(version: string, href: string) {
  const base = `/api/listen/${version.toLowerCase()}${href.replace(/^\/bible/, "")}`;
  const r = await fetch(base);
  if (!r.ok) return undefined;
  const c = (await r.json()) as MiniChapter;
  // the voice the listener picked, where it reads this chapter
  const voice = readNarrator(c.version);
  if (voice) {
    const v = await fetch(`${base}/${voice}`);
    if (v.ok) c.audio = (await v.json()) as MiniChapter["audio"];
  }
  return c;
}

export function MiniReader() {
  const path = usePathname();
  const el = useRef<HTMLAudioElement | null>(null);
  const part = useRef(0);
  const [chapter, setChapter] = useState<MiniChapter>();
  const [playing, setPlaying] = useState(false);
  useTimeSpent("listen", playing);
  const [now, setNow] = useState(0);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<Record<string, string>>();
  /** The open panel: the chapter's words, or what it touches. */
  const [tab, setTab] = useState<"text" | "context">("text");
  const [context, setContext] = useState<{ key: string; c?: MiniContext }>();
  const [failed, setFailed] = useState(false);
  /** Autoplay reached a hard chapter: the reading waits on its note, the
   * music and the sound of the scene play on (MVP goal 13). */
  const [held, setHeld] = useState(false);
  const list = useRef<HTMLOListElement>(null);

  const pieces = chapter ? piecesOf(chapter) : [];
  const from = chapter?.audio.start ?? 0;

  const verses = chapter?.audio.verses ?? [];
  const vi = verses.findLastIndex((v) => v.start <= now + 1);
  const verse = verses[Math.max(0, vi)];

  // the music and the sound of the scene carry on under the reading, taken
  // up from the chapter page without a break (sound-bed.ts keeps the tracks)
  const beds = chapter?.beds ?? [];
  // the mixer in the player (Rob, 2026-12-08: "the mini player needs to have
  // ambiance controls"): the app's one sound controller's levels
  // (lib/sound/controller.ts), the same as the chapter page's
  const sounds = soundCtl.useSound();
  const mix = sounds.mix;
  const voiceLevel = soundCtl.level("voice", sounds);
  function setLevel(layer: keyof Mix, v: number) {
    soundCtl.setLevel(layer, v);
  }
  const gainDb = chapter?.audio.gainDb;
  useEffect(() => {
    if (el.current) levelReading(el.current, gainDb, voiceLevel);
  }, [voiceLevel, gainDb, chapter]);
  const music = useSoundBed({
    kind: "music",
    beds: beds.filter((b) => b.clip.kind === "music"),
    verse: verse?.v ?? 0,
    playing: playing || held,
    level: mix.music,
  });
  const sound = useSoundBed({
    kind: "sound",
    beds: beds.filter((b) => b.clip.kind === "sound"),
    verse: verse?.v ?? 0,
    playing: playing || held,
    level: mix.sound,
  });

  /** Play chapter c from ms on its clock. */
  function load(c: MiniChapter, at: number, speed?: number, play = true) {
    const ps = piecesOf(c);
    const k = Math.max(
      0,
      ps.findLastIndex((p) => p.at <= at),
    );
    part.current = k;
    const src = new URL(mediaUrl(ps[k].src), location.href).href;
    // asked with CORS where its host sends it, so it can be raised
    // (reader-level.ts); one routed for another host's file is replaced
    const a = (el.current = readingAudio(el.current, src));
    const rate = speed ?? (a.playbackRate || 1);
    if (a.src !== src) a.src = src;
    levelReading(a, c.audio.gainDb, soundCtl.level("voice"));
    a.playbackRate = rate;
    const go = () => {
      a.currentTime = (ps[k].start + at - ps[k].at) / 1000;
      a.playbackRate = rate;
      if (play)
        void a.play().catch(() => {
          setPlaying(false);
        });
    };
    if (a.readyState >= 1) go();
    else a.addEventListener("loadedmetadata", go, { once: true });
    setChapter(c);
    setNow(at);
    setFailed(false);
  }

  /** The chapter page's own audio, played on from here: it goes back to the
   * page, never on to another chapter. */
  const adopted = useRef<HTMLAudioElement | null>(null);
  function letGo() {
    if (el.current && el.current === adopted.current) el.current = null;
    adopted.current = null;
  }

  /** Stop; `giveBack` leaves the page's own audio playing for the page. */
  function stop(giveBack = false) {
    if (!(giveBack && el.current === adopted.current)) el.current?.pause();
    letGo();
    setPlaying(false);
    setHeld(false);
    setChapter(undefined);
    setOpen(false);
    setText(undefined);
  }

  const onHandoff = useEffectEvent((e: Event) => {
    const { el: own, part: k, ...h } = (e as CustomEvent<MiniHandoff>).detail;
    if (!own) return load(h, h.at, h.rate);
    el.current?.pause();
    el.current = own;
    adopted.current = own;
    part.current = k ?? 0;
    setChapter(h);
    setNow(h.at);
    setFailed(false);
    // a page taken down for good stops its audio: start it again
    if (own.paused) void own.play().catch(() => setPlaying(false));
  });
  const onClaim = useEffectEvent((e: Event) => {
    const claim = (e as CustomEvent<MiniClaim>).detail;
    if (!chapter || chapter.href !== claim.href) return;
    if (chapter.version !== claim.version) return;
    claim.at = now;
    // the chapter page takes up the music and the sound of the scene
    music.handOff();
    sound.handOff();
    stop(true);
  });
  const onStop = useEffectEvent(() => {
    if (chapter) stop();
  });
  const onStart = useEffectEvent(async (e: Event) => {
    const { book, chapter: n } = (
      e as CustomEvent<{ book: string; chapter: number }>
    ).detail;
    const c = await fetchChapter(readTranslation(), `/bible/${book}/${n}`);
    if (c) load(c, c.audio.verses[0]?.start ?? c.audio.start ?? 0);
  });
  useEffect(() => {
    const h = (e: Event) => onHandoff(e);
    const c = (e: Event) => onClaim(e);
    const s = () => onStop();
    const st = (e: Event) => void onStart(e);
    window.addEventListener(MINI_HANDOFF, h);
    window.addEventListener(MINI_CLAIM, c);
    window.addEventListener(MINI_STOP, s);
    window.addEventListener(MINI_START, st);
    return () => {
      window.removeEventListener(MINI_HANDOFF, h);
      window.removeEventListener(MINI_CLAIM, c);
      window.removeEventListener(MINI_STOP, s);
      window.removeEventListener(MINI_START, st);
    };
  }, []);

  // BSB or KJV, one setting for the site: switched here or anywhere else,
  // the reading changes to it at the verse it was on (Rob, 2026-12-08:
  // "both the new one and the site wide one")
  const onTranslation = useEffectEvent(async () => {
    const t = readTranslation();
    if (!chapter || chapter.version === t) return;
    const c = await fetchChapter(t, chapter.href);
    if (!c) return;
    const at =
      c.audio.verses.find((x) => x.v === verse?.v)?.start ??
      c.audio.verses[0]?.start ??
      c.audio.start ??
      0;
    setText(undefined);
    load(c, at, undefined, playing);
  });
  useEffect(() => subscribeTranslation(() => void onTranslation()), []);

  /** The chapter's reading is over: the next, with autoplay on. */
  const ended = useEffectEvent(async () => {
    const k = part.current + 1;
    if (chapter && k < pieces.length) {
      letGo();
      load(chapter, pieces[k].at, el.current?.playbackRate);
      return;
    }
    const next = chapter?.next;
    if (chapter && next && autoplayOn() && (await onTo(next.href))) return;
    el.current?.pause();
    setPlaying(false);
  });
  /** On to the chapter at href, on an audio of its own; a hard one waits
   * on its note while the reader's notes are on. False if it won't load. */
  async function onTo(href: string) {
    if (!chapter) return false;
    music.handOff();
    sound.handOff();
    const c = await fetchChapter(chapter.version, href);
    if (!c) return false;
    const wait = !!c.hard && hardNotesOn();
    letGo();
    setText(undefined);
    load(
      c,
      c.audio.verses[0]?.start ?? c.audio.start ?? 0,
      el.current?.playbackRate,
      !wait,
    );
    setHeld(wait);
    return true;
  }
  /** The hard chapter's note read: on with its reading. */
  function readOn() {
    setHeld(false);
    void el.current?.play().catch(() => setFailed(true));
  }
  /** Past the hard chapter, to the one after (which may wait too). */
  async function skipOn() {
    const next = chapter?.next;
    setHeld(false);
    if (!next || !(await onTo(next.href))) setPlaying(false);
  }
  const tick = useEffectEvent(() => {
    const a = el.current;
    if (!a || !chapter) return;
    const p = pieces[part.current];
    const inFile = a.currentTime * 1000;
    if (inFile >= p.end && !a.paused) {
      void ended();
      return;
    }
    setNow(p.at + inFile - p.start);
  });
  useEffect(() => {
    if (!chapter) return;
    const a = el.current;
    if (!a) return;
    const t = () => tick();
    const on = () => {
      setPlaying(true);
      setHeld(false);
      startedListening();
    };
    const off = () => setPlaying(false);
    const end = () => void ended();
    const err = () => setFailed(true);
    a.addEventListener("timeupdate", t);
    a.addEventListener("play", on);
    a.addEventListener("pause", off);
    a.addEventListener("ended", end);
    a.addEventListener("error", err);
    setPlaying(!a.paused);
    return () => {
      a.removeEventListener("timeupdate", t);
      a.removeEventListener("play", on);
      a.removeEventListener("pause", off);
      a.removeEventListener("ended", end);
      a.removeEventListener("error", err);
    };
  }, [chapter]);

  // the lock screen and headphones
  useEffect(() => {
    if (!chapter || !("mediaSession" in navigator)) return;
    const s = navigator.mediaSession;
    s.metadata = new MediaMetadata({
      title: chapter.label,
      artist: chapter.audio.narrator,
      album:
        chapter.version === "KJV"
          ? "King James Version"
          : "Berean Standard Bible",
    });
    s.setActionHandler("play", () => void el.current?.play());
    s.setActionHandler("pause", () => el.current?.pause());
    return () => {
      s.setActionHandler("play", null);
      s.setActionHandler("pause", null);
    };
  }, [chapter]);

  // the chapter's words, when opened, or read on the Atlas (its watch mode
  // shows the verse as a subtitle)
  const wantText = open || (playing && pathOnAtlas(path));
  useEffect(() => {
    if (!wantText || !chapter || text) return;
    let gone = false;
    void fetch(
      `/api/verses/${chapter.version.toLowerCase()}/${chapter.book}/${chapter.chapter}`,
    )
      .then((r) => (r.ok ? r.json() : undefined))
      .then((t) => !gone && t && setText(t));
    return () => {
      gone = true;
    };
  }, [wantText, chapter, text]);
  // and who says what in it, for the speaker beside the verse
  const voicesKey =
    wantText && chapter
      ? `${chapter.version.toLowerCase()}/${chapter.book}/${chapter.chapter}`
      : undefined;
  const [voices, setVoices] = useState<{ key: string; v?: MiniVoices }>();
  useEffect(() => {
    if (!voicesKey || voices?.key === voicesKey) return;
    let gone = false;
    void fetch(`/api/voices/${voicesKey}`)
      .then((r) => (r.ok ? (r.json() as Promise<MiniVoices>) : undefined))
      .then((v) => !gone && setVoices({ key: voicesKey, v }));
    return () => {
      gone = true;
    };
  }, [voicesKey, voices?.key]);
  const vo = voices?.key === voicesKey ? voices?.v : undefined;
  const said = (() => {
    // the verse's speaker for the whole verse: the one speaking now, else
    // the last to have spoken in it, else the first who will
    const ranges = (verse && vo?.speech[verse.v]) || [];
    const at = verse?.words.findLast((w) => w[2] <= now + 1)?.[0] ?? -1;
    const now_ = ranges.find((r) => at >= r.start && at < r.end);
    const s = now_ ?? ranges.findLast((r) => r.end <= at) ?? ranges.at(0);
    const known = s?.who ? vo?.speakers[s.who] : undefined;
    const name = s?.speaker ?? known?.name;
    if (!s || !name) return "";
    const voice: NonNullable<MiniScene["voice"]> = {
      name,
      kind: known?.kind ?? "person",
      ...((known?.portrait ?? s.portrait) && {
        portrait: known?.portrait ?? s.portrait,
      }),
      ...((s.divine || known?.divine) && { divine: true }),
      ...((s.who === "lord" || s.god) && { god: true }),
      ...(s === now_ && { speaking: true }),
    };
    return JSON.stringify(voice);
  })();

  // what the chapter touches, ready for when it is asked for
  const ctxKey = chapter && `${chapter.book}/${chapter.chapter}`;
  useEffect(() => {
    if (!ctxKey || context?.key === ctxKey) return;
    let gone = false;
    void fetch(`/api/chapter-context/${ctxKey}`)
      .then((r) => (r.ok ? (r.json() as Promise<MiniContext>) : undefined))
      .then((c) => !gone && setContext({ key: ctxKey, c }));
    return () => {
      gone = true;
    };
  }, [ctxKey, context?.key]);

  // on the Atlas the map follows the reading: to the places each verse
  // names, once each time they change
  const onAtlas = pathOnAtlas(path);
  const [follow, setFollow] = useState(() =>
    typeof window === "undefined" ? true : mapFollowOn(),
  );
  const sent = useRef("");
  const ctx = context?.key === ctxKey ? context?.c : undefined;
  const here = ctx?.places
    .filter((p) => p.place && p.verses.includes(verse?.v ?? 0))
    .map((p) => p.place!);
  const hereKey = here?.join(" ") ?? "";
  useEffect(() => {
    if (!onAtlas || !follow || !hereKey || hereKey === sent.current) return;
    sent.current = hereKey;
    window.dispatchEvent(
      new CustomEvent(MINI_PLACES, { detail: hereKey.split(" ") }),
    );
  }, [onAtlas, follow, hereKey]);
  // and turns to the chapter's era, once a chapter
  const eraSent = useRef("");
  useEffect(() => {
    const era = ctx?.eraId;
    if (!onAtlas || !follow || !era || eraSent.current === ctxKey) return;
    eraSent.current = ctxKey ?? "";
    window.dispatchEvent(new CustomEvent(MINI_ERA, { detail: era }));
  }, [onAtlas, follow, ctx?.eraId, ctxKey]);
  // and takes on the scene: the sound of it playing now, as weather (what
  // of it shows is the waves menu's, lib/scene-look.ts)
  const v = verse?.v ?? 0;
  const clip = playing
    ? (beds.find((b) => b.clip.kind === "sound" && b.from <= v && v <= b.to)
        ?.clip.id ?? null)
    : null;
  const sceneOn = onAtlas && follow && playing;
  const chapterPlaces =
    onAtlas && follow
      ? [...new Set(ctx?.places.flatMap((p) => (p.place ? [p.place] : [])))]
          .sort()
          .join(" ")
      : "";
  const line = sceneOn ? text?.[String(v)] : undefined;
  const spoken = line
    ? vo?.speech[v]?.map(({ start, end, divine }) => ({
        start,
        end,
        ...(divine && { divine }),
      }))
    : undefined;
  const spokenKey = JSON.stringify(spoken ?? null);
  const swell = !!line && playing;
  // the word being read, frame by frame: the audio's own clock ticks
  // about four times a second, which skipped the short words (Rob,
  // 2026-12-08: "the short words are not scaling"). Set only when it changes.
  const [wordNow, setWordKey] = useState("");
  const wordKey = swell ? wordNow : "";
  const wordAt = useEffectEvent(() => {
    const a = el.current;
    const p = pieces[part.current];
    if (!a || !p) return "";
    const t = p.at + a.currentTime * 1000 - p.start;
    const vs = verses.findLast((x) => x.start <= t + 1);
    // a little early, as the eye expects the word with the sound
    const w = vs?.words.find((w) => w[2] <= t + 40 && t + 40 < w[3]);
    return w && vs?.v === v ? `${w[0]}-${w[1]}` : "";
  });
  useEffect(() => {
    if (!swell) return;
    let raf = 0;
    // each word holds at least 120ms, or the shortest ("of", "to") were
    // gone before they could swell; the next one catches up at once
    let shown = "";
    let since = 0;
    const loop = (t: number) => {
      const w = wordAt();
      if (w !== shown && (t - since >= 120 || !shown)) {
        shown = w;
        since = t;
        setWordKey(w);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [swell]);
  useEffect(() => {
    if (!onAtlas) return;
    const detail: MiniScene = {
      on: sceneOn,
      clip: sceneOn ? clip : null,
      places: chapterPlaces ? chapterPlaces.split(" ") : [],
      placeless: onAtlas && follow && !!ctx && !chapterPlaces,
      dark: sceneOn && !!ctxKey && v < (DARK_UNTIL[ctxKey] ?? 0),
      room: sceneOn
        ? ctx?.rooms?.find((r) => r.from <= v && v <= r.to)?.band
        : undefined,
      line: line
        ? {
            v,
            text: line,
            speech: spoken,
            ...(wordKey && {
              word: wordKey.split("-").map(Number) as [number, number],
            }),
          }
        : undefined,
      voice: sceneOn && said ? JSON.parse(said) : undefined,
    };
    window.dispatchEvent(new CustomEvent(MINI_SCENE, { detail }));
    // spoken is read through spokenKey, its value; the word through wordKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    onAtlas,
    sceneOn,
    clip,
    chapterPlaces,
    follow,
    ctx,
    ctxKey,
    line,
    v,
    said,
    spokenKey,
    wordKey,
  ]);
  // a new chapter, or coming back to the Atlas: go to the places again
  useEffect(() => {
    sent.current = "";
    if (!onAtlas) eraSent.current = "";
  }, [ctxKey, onAtlas]);

  // the open player covers the right side: the Atlas moves its card left
  const shown = !!chapter && path !== chapter.href;
  useEffect(() => {
    const html = document.documentElement;
    html.toggleAttribute("data-mini-open", open && shown);
    html.toggleAttribute("data-mini-on", shown);
    return () => {
      html.removeAttribute("data-mini-open");
      html.removeAttribute("data-mini-on");
    };
  }, [open, shown]);

  // the verse being read stays in view in the open panel
  useEffect(() => {
    const ol = list.current;
    const li = ol?.querySelector<HTMLElement>(`[data-v="${verse?.v}"]`);
    if (!ol || !li) return;
    ol.scrollTo({
      top: li.offsetTop - ol.clientHeight / 3,
      behavior: "smooth",
    });
  }, [verse?.v, open, text]);

  function seek(ms: number) {
    if (!chapter) return;
    load(chapter, ms);
  }
  /** A verse tapped in the open text: read from there. */
  function pickVerse(e: React.MouseEvent) {
    const start = (e.target as HTMLElement).closest<HTMLElement>("[data-start]")
      ?.dataset.start;
    if (start) seek(Number(start));
  }
  function step(by: 1 | -1) {
    const here = verses[vi];
    const to =
      by === 1
        ? verses[vi + 1]
        : here && now - here.start > 2000
          ? here
          : verses[Math.max(0, vi - 1)];
    if (to) seek(to.start);
  }
  function toggle() {
    const a = el.current;
    if (!a) return;
    if (a.paused) void a.play().catch(() => setFailed(true));
    else a.pause();
  }

  // the reading as the app's sound controller knows it: claimed while a
  // chapter is in the mini reader, let go when it closes
  const ctl = useRef<soundCtl.Player>(null);
  const toggleNow = useRef(toggle);
  useEffect(() => {
    toggleNow.current = toggle;
  });
  useEffect(() => {
    if (!chapter) {
      if (ctl.current) soundCtl.release(ctl.current);
      ctl.current = null;
      return;
    }
    if (ctl.current?.href !== chapter.href) {
      ctl.current = {
        source: "mini",
        label: chapter.label,
        href: chapter.href,
        play: () => el.current?.paused && toggleNow.current(),
        pause: () => el.current?.pause(),
      };
      soundCtl.claim(ctl.current, playing);
    } else soundCtl.playing(ctl.current, playing);
  }, [chapter, playing]);

  // on its own chapter's page the page's player has it
  if (!chapter || path === chapter.href) return null;

  const duration = chapter.audio.duration;
  const progress = Math.min(1, Math.max(0, (now - from) / duration));

  return (
    <>
      {onAtlas && follow && ctx && (
        <AtlasPops
          pops={ctx.pops}
          verse={verse?.v ?? 0}
          chapter={ctxKey ?? ""}
          playing={playing}
        />
      )}
      {onAtlas && (
        // the Atlas's Watch mode hides the player above; this one sits in
        // the bottom letterbox instead (Rob, 2026-12-08: "the letterbox
        // needs a player probably in the bottom center")
        <div
          role="region"
          aria-label={`Reading aloud: ${chapter.label}`}
          className="cinema-show pointer-events-none fixed inset-x-0 bottom-0 z-50 h-[9vh] items-center justify-start pl-3 font-ui text-white sm:justify-center sm:pl-0"
        >
          <div className="pointer-events-auto flex items-center gap-1">
            <CinemaButton label="The verse before" onClick={() => step(-1)}>
              <SkipBack aria-hidden className="size-4" />
            </CinemaButton>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause the reading" : "Play the reading"}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[oklch(0.14_0.005_60)] hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {playing ? (
                <Pause aria-hidden className="size-4" />
              ) : (
                <Play aria-hidden className="size-4 translate-x-px" />
              )}
            </button>
            <CinemaButton label="The next verse" onClick={() => step(1)}>
              <SkipForward aria-hidden className="size-4" />
            </CinemaButton>
            <div className="ml-3 w-[min(16rem,40vw)] max-sm:w-[30vw]">
              <p className="flex justify-between gap-3 text-[0.6875rem] tracking-[0.08em] text-white/60">
                <span className="truncate">{chapter.label}</span>
                <span className="shrink-0">
                  {failed ? "Wouldn’t play" : `Verse ${verse?.v ?? 1}`}
                </span>
              </p>
              <ProgressBar
                value={progress}
                max={1}
                size="xs"
                tone="inverse"
                live
                className="mt-1.5"
              />
            </div>
          </div>
        </div>
      )}
      <div
        role="region"
        aria-label={`Reading aloud: ${chapter.label}`}
        className={cn(
          "cinema-hide fixed inset-x-3 bottom-3 z-40 font-ui transition-[opacity,translate] duration-300 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[24rem] starting:translate-y-2 starting:opacity-0",
          // the Atlas keeps its era timeline along the bottom, unless folded
          path.startsWith("/atlas") &&
            "bottom-32 sm:bottom-28 [html[data-eras-folded]_&]:bottom-16 sm:[html[data-eras-folded]_&]:bottom-5",
        )}
      >
        <div
          className={cn(
            PANEL_FLOATING,
            "overflow-hidden bg-surface-raised/95 backdrop-blur-sm",
          )}
        >
          {open && (
            <div
              role="tablist"
              aria-label="Show"
              className="flex gap-1 border-b border-rule px-3 pt-2"
            >
              {(
                [
                  ["text", "The text"],
                  ["context", "In this chapter"],
                ] as const
              ).map(([id, name]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={cn(
                    "-mb-px border-b-2 px-2 pb-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                    tab === id
                      ? "border-ink text-ink"
                      : "border-transparent text-ink-muted hover:text-ink",
                  )}
                >
                  {name}
                </button>
              ))}
              <Segmented
                label="Bible text"
                size="sm"
                value={chapter.version}
                onChange={applyTranslation}
                className="mb-1.5 ml-auto"
                options={[
                  {
                    value: "BSB",
                    label: "BSB",
                    title: "Berean Standard Bible",
                  },
                  { value: "KJV", label: "KJV", title: "King James Version" },
                ]}
              />
            </div>
          )}
          {open && tab === "context" && (
            <MiniContextPanel
              follow={
                onAtlas
                  ? {
                      on: follow,
                      set: (on) => {
                        setMapFollow(on);
                        setFollow(on);
                        sent.current = "";
                      },
                    }
                  : undefined
              }
              context={ctx}
              loading={context?.key !== ctxKey}
              verse={verse?.v ?? 1}
            />
          )}
          {open && tab === "text" && (
            <ol
              ref={list}
              onClick={pickVerse}
              className="relative max-h-[min(22rem,45dvh)] space-y-1 overflow-y-auto border-b border-rule px-4 py-3 font-reading text-[1.0625rem] leading-relaxed"
            >
              {!text && (
                <li role="status" aria-busy="true">
                  <span className="sr-only">Opening the chapter…</span>
                  <SkVerses verses={5} />
                </li>
              )}
              {text &&
                Object.entries(text).map(([n, words]) => {
                  const v = Number(n);
                  const at = verses.find((x) => x.v === v);
                  const lit = v === verse?.v;
                  return (
                    <li key={n} data-v={v}>
                      <button
                        type="button"
                        data-start={at?.start}
                        aria-current={lit ? "true" : undefined}
                        className={cn(
                          "-mx-2 w-[calc(100%+1rem)] rounded-md px-2 py-0.5 text-left transition-colors duration-300",
                          lit
                            ? "bg-surface-sunken text-ink"
                            : "text-ink-muted hover:text-ink",
                        )}
                      >
                        <sup className="mr-1 font-ui text-[0.65rem] text-ink-muted">
                          {v}
                        </sup>
                        {words}
                      </button>
                    </li>
                  );
                })}
            </ol>
          )}
          {held && chapter.hard && (
            // autoplay reached a hard chapter: its note, and the reader
            // decides (MVP goal 13), as on the chapter page
            <div
              role="group"
              aria-label={`Before ${chapter.label}`}
              className="border-b border-rule px-4 py-3"
            >
              <p className="type-ui-caption text-ink">
                {chapter.hard}{" "}
                <Link
                  href="/about/hard-stories"
                  className="whitespace-nowrap link-underline"
                >
                  Why the Bible tells hard stories
                </Link>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={readOn}
                  className={buttonClass("primary", "sm")}
                >
                  I understand
                </button>
                {chapter.next && (
                  <button
                    type="button"
                    onClick={() => void skipOn()}
                    data-tip={`Go on to ${chapter.next.label}`}
                    className={buttonClass("secondary", "sm")}
                  >
                    Skip to the next chapter
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 p-2">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause the reading" : "Play the reading"}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-on-ink hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {playing ? (
                <Pause aria-hidden className="size-4.5" />
              ) : (
                <Play aria-hidden className="size-4.5 translate-x-px" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="min-w-0 flex-1 rounded-lg px-1.5 py-1 text-left hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
            >
              <span className="flex items-center gap-1 text-sm font-medium text-ink">
                <span className="truncate">{chapter.label}</span>
                <ChevronDown
                  aria-hidden
                  className={cn(
                    "size-3.5 shrink-0 text-ink-muted transition-transform",
                    !open && "rotate-180",
                  )}
                />
              </span>
              <span className="block truncate text-xs text-ink-muted">
                {failed
                  ? "The reading wouldn’t play"
                  : `Verse ${verse?.v ?? 1} · ${chapter.audio.narrator}${chapter.audio.ai ? " (AI voice)" : ""}`}
              </span>
              <ProgressBar
                value={progress}
                max={1}
                size="xs"
                live
                className="mt-1"
              />
            </button>
            <MiniButton label="The verse before" onClick={() => step(-1)}>
              <SkipBack aria-hidden className="size-4" />
            </MiniButton>
            <MiniButton label="The next verse" onClick={() => step(1)}>
              <SkipForward aria-hidden className="size-4" />
            </MiniButton>
            <Link
              href={`${chapter.href}#${chapter.version.toLowerCase()}-v${verse?.v ?? 1}`}
              aria-label="Open in the reader"
              title="Open in the reader"
              className="grid size-9 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
            >
              <BookOpenText aria-hidden className="size-4" />
            </Link>
            {(beds.length > 0 || (onAtlas && follow)) && (
              <SoundMix
                id="mini-sound-mix"
                look={
                  onAtlas && follow
                    ? { weather: true, scenes: true }
                    : undefined
                }
                end
                className="max-sm:hidden"
                mix={mix}
                onLevel={setLevel}
                music={beds.some((b) => b.clip.kind === "music")}
                sound={beds.some((b) => b.clip.kind === "sound")}
              />
            )}
            <MiniButton label="Stop the reading" onClick={() => stop()}>
              <X aria-hidden className="size-4" />
            </MiniButton>
          </div>
        </div>
      </div>
    </>
  );
}

function MiniButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-tip={label}
      className="grid size-9 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
    >
      {children}
    </button>
  );
}

function CinemaButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      data-tip={label}
      className="grid size-9 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
    >
      {children}
    </button>
  );
}

const pathOnAtlas = (path: string) => path.startsWith("/atlas");
