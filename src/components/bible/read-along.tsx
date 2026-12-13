"use client";
/**
 * Listen to the chapter and read along (Rob, 2026-12-07: "the context could
 * update as the person reads and we could highlight the words being read";
 * "a speaker bubble for dialogue ... at the bottom left").
 *
 * Bob Souer's public-domain reading of the BSB streams from openbible.com,
 * and a LibriVox reading of the KJV from archive.org, each version's player
 * acting only while its version is the one shown; the timings (src/lib/content/chapter-audio.ts) say when each word is
 * spoken. While it plays, the word being read is lit (the CSS Custom
 * Highlight API, so the chapter's markup is untouched), the text follows the
 * voice unless the reader has just scrolled, the panel marks who and what
 * belongs to the verse, and whoever is speaking shows at the bottom left.
 * The verse menu's "Play from here" (verse-menu.tsx) starts it at a verse.
 */
import { useRouter } from "next/navigation";
import { GodMark } from "@/components/myrtle/god-mark";
import {
  Ellipsis,
  ListEnd,
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  Mic,
  Music,
  PanelRight,
  TextCursorInput,
  Volume2,
  X,
} from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { hardNotesOn, useAiArt } from "@/lib/prefs";
import { useSceneLook } from "@/lib/scene-look";
import { Portrait } from "@/components/myrtle/portrait";
import { SheetClose } from "@/components/myrtle/then-now-chip";
import { cn } from "@/lib/cn";
import type { ChapterAudio } from "@/lib/content/chapter-audio";
import { useTimeSpent } from "@/lib/progress/hooks";
import type { Speaker } from "@/lib/content/bible-chapter";
import type { VerseSpeech } from "@/lib/speech-tags";
import { startedListening } from "@/lib/listen-tour";
import { readTranslation, subscribeTranslation } from "@/lib/translation";
import { sendNowVerse } from "@/lib/now-verse";
import { claimFromMini, handToMini, stopMini } from "@/lib/mini-reader";
import { PLAY_FROM } from "./verse-menu";
import { HARD_STORIES_HREF } from "./hard-note";
import { useSoundBed, type Bed, type BedKind } from "./sound-bed";
import { SoundMix, readMix, saveMix, type Mix } from "./sound-mix";
import { READ_SCENE, type ReadScene } from "./reading-scene";
import {
  AUTOPLAY_KEY,
  AUTOSTART_KEY,
  COUNTDOWN,
  HEARD_SHARE,
  OPEN_CHECK,
  autoplayOn,
  sendChapterFinished,
} from "@/lib/chapter-finish";

type Word = { v: number; from: number; to: number; start: number; end: number };

const SPEEDS = [1, 1.25, 1.5, 0.85];
/** The speeds slowest first, for the menu. */
const ORDER = [3, 0, 1, 2];
const FOCUS_KEY = "myrtle:read-focus";
const PANEL_KEY = "myrtle:read-panel";
/** How long a new piece of music names itself. */
const TUNE_MS = 7000;
/** The piece last named, across chapters. */
let namedTune: string | undefined;
/**
 * The Highlight API paints the word being read in Safari, but not in Chrome
 * on iOS (Rob, 2026-12-10), whose web view may leave it out; there, and
 * wherever the API is missing, the washes are boxes drawn behind the text
 * instead, measured from the same range.
 */
function paintsBoxes() {
  return (
    !("highlights" in CSS) || /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)
  );
}

function litBoxes(name: string, range?: Range) {
  for (const old of document.querySelectorAll(`[data-lit="${name}"]`))
    old.remove();
  const host = range?.startContainer.parentElement?.closest(".read-scripture");
  if (!range || !(host instanceof HTMLElement)) return;
  host.classList.add("read-lit-host");
  const at = host.getBoundingClientRect();
  for (const r of range.getClientRects()) {
    if (!r.width) continue;
    const box = document.createElement("span");
    box.dataset.lit = name;
    box.setAttribute("aria-hidden", "true");
    box.className = `read-lit read-lit-${name}`;
    box.style.left = `${r.left - at.left + host.scrollLeft}px`;
    box.style.top = `${r.top - at.top + host.scrollTop}px`;
    box.style.width = `${r.width}px`;
    box.style.height = `${r.height}px`;
    host.append(box);
  }
}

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

/** A voice the listener can pick for this chapter (narrators.ts). */
export type VoiceChoice = { id: string; name: string; ai: boolean };

export function ReadAlong({
  audio,
  voices = [],
  onVoice,
  startAt,
  speech,
  speakers,
  cues,
  prefix,
  next,
  beds = [],
  bedCredits = [],
  bedStatus = "draft",
  scenes = false,
  hard,
}: {
  /** A hard chapter's note (content/hard-chapters.json): autoplay waits on
   * it before reading this chapter, while the reader's notes are on. */
  hard?: string;
  /** The voices that can read this chapter, for the picker under the
   * player (read-along-voices.tsx). One or none: no picker. */
  voices?: VoiceChoice[];
  /** The listener picked a voice, while at this verse (if reading). */
  onVoice?: (id: string, verse?: number) => void;
  /** Open and play from this verse at once: a new voice picked mid-read. */
  startAt?: number;
  /** The page has painted scenes, for the waves menu's switch. */
  scenes?: boolean;
  /** Draft until Rob has listened to this chapter's sounds in place. */
  bedStatus?: "draft" | "approved";
  /** Who made each sound under the reading, and its licence. */
  bedCredits?: Array<{
    id: string;
    kind: BedKind;
    title: string;
    credit: string;
    license: string;
    sourceUrl: string;
    year?: number;
  }>;
  audio: ChapterAudio;
  /** The sound under the reading, by stretch of verses (sound-bed.ts). */
  beds?: Bed[];
  /** The chapter after this one, to play next when it ends. */
  next?: { href: string; label: string };
  /** Each verse's spoken ranges, innermost first (as the text sets them). */
  speech: Record<number, VerseSpeech[]>;
  speakers: Record<string, Speaker>;
  /** What the panel turns to at each verse (content/books/<id>/cues/). */
  cues: Record<number, string>;
  /** The verse ids' prefix: `${prefix}-v${n}`. */
  prefix: string;
}) {
  const router = useRouter();
  const player = useRef<HTMLAudioElement>(null);
  /** This player's version: it acts only while that version is shown. */
  const version = prefix.toUpperCase();
  // the chapter's window in the file (all of it, unless windowed)
  const from = audio.start ?? 0;
  const to = audio.end ?? audio.duration;
  /** The files the chapter is read in, in order: one, unless a part ends
   * partway through it. The player plays the piece the clock is in and
   * hands over to the next where one ends. */
  const pieces = audio.pieces ?? [
    { src: audio.src, start: from, end: to, at: from },
  ];
  const els = useRef<(HTMLAudioElement | null)[]>([]);
  const part = useRef(0);
  /** Where the reading is on the chapter's clock. */
  function clockOf(el: HTMLAudioElement) {
    const p = pieces[part.current];
    return p.at + el.currentTime * 1000 - p.start;
  }
  /** Play piece k from here on: the one before stops. */
  function toPiece(k: number) {
    const el = els.current[k];
    if (!el) return player.current;
    if (k !== part.current) {
      const was = player.current;
      part.current = k;
      player.current = el;
      el.playbackRate = SPEEDS[speed];
      was?.pause();
    }
    return el;
  }
  /** The end of a piece: on to the next, or the reading is over. */
  function onward() {
    const k = part.current + 1;
    if (k >= pieces.length) {
      player.current?.pause();
      finished();
      return;
    }
    const el = toPiece(k);
    if (!el) return;
    el.currentTime = pieces[k].start / 1000;
    void el.play().catch(() => setFailed(true));
  }
  const [open, setOpen] = useState(false);
  /** Seconds before the next chapter starts: the bar is a countdown ring
   * (Rob, 2026-12-07: "they animate closed into a circle and then count
   * down ... then they regrow"). */
  const [left, setLeft] = useState<number | null>(null);
  /** Autoplay arrived at a hard chapter: the reading waits on its note
   * (MVP goal 13), the music and the sound of the scene play on. */
  const [holding, setHolding] = useState(false);
  /** Started by the chapter before: the bar grows out of its ring. */
  const [grow, setGrow] = useState(false);
  const [playing, setPlaying] = useState(false);
  useTimeSpent("listen", playing);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [voice, setVoice] = useState<
    (Speaker & { key: string; god?: boolean }) | undefined
  >();
  // the last voice stays while its chip fades out (Rob, 2026-12-07)
  const [said, setSaid] = useState(voice);
  if (voice && voice !== said) setSaid(voice);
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
  const shown = useRef({ word: -2, verse: -1, cue: "" });
  /** Where the line being read was, to see when it moves on. */
  const lastLine = useRef(-1);
  /** Typewriter mode (Rob, 2026-12-07, optional): the line being read stays
   * at one height and the other verses fade back. Kept per device. */
  const [focusOn, setFocusOn] = useState(false);
  const focus = useRef(false);
  useEffect(() => {
    const on = localStorage.getItem(FOCUS_KEY) === "on";
    focus.current = on;
    setFocusOn(on);
  }, []);
  function toggleFocus() {
    const on = !focus.current;
    focus.current = on;
    setFocusOn(on);
    lastLine.current = -1;
    if (on) localStorage.setItem(FOCUS_KEY, "on");
    else localStorage.removeItem(FOCUS_KEY);
  }
  /** Play the next chapter when this one ends (Rob, 2026-12-07: "another
   * toggle on the player control"). On unless turned off; kept per device. */
  const [autoNext, setAutoNext] = useState(true);
  useEffect(() => {
    setAutoNext(localStorage.getItem(AUTOPLAY_KEY) !== "off");
  }, []);
  function toggleAutoNext() {
    const on = !autoNext;
    setAutoNext(on);
    if (on) localStorage.removeItem(AUTOPLAY_KEY);
    else localStorage.setItem(AUTOPLAY_KEY, "off");
  }
  /** How much of the reading has been heard, not skipped (ms of the
   * recording): a reading jumped to its end doesn't finish the chapter.
   * Counted from timeupdate, which keeps firing with the screen off. */
  const heard = useRef(0);
  const heardAt = useRef(-1);
  function hear() {
    const el = player.current;
    if (!el) return;
    const p = pieces[part.current];
    const inFile = el.currentTime * 1000;
    // a windowed file holds more than the chapter: its piece ends here
    if (inFile >= p.end && !el.paused) {
      onward();
      return;
    }
    // the next piece loads ahead, so the hand-over has no gap
    const after = els.current[part.current + 1];
    if (after && inFile > p.end - 30000 && after.preload !== "auto") {
      after.preload = "auto";
      after.load();
    }
    const t = clockOf(el);
    const d = t - heardAt.current;
    if (heardAt.current >= 0 && d > 0 && d < 2000) heard.current += d;
    heardAt.current = t;
  }
  // the chapter before ended with "play the next": carry on
  useEffect(() => {
    // the ask names its page: one for another page went unanswered
    const ask = sessionStorage.getItem(AUTOSTART_KEY);
    if (ask && ask !== location.pathname)
      sessionStorage.removeItem(AUTOSTART_KEY);
    if (ask !== location.pathname) return;
    // the shown version's player only. The other drops the ask once this
    // commit's effects have run, in case the shown version has no reading
    if (readTranslation() !== version) {
      const id = setTimeout(() => sessionStorage.removeItem(AUTOSTART_KEY));
      return () => clearTimeout(id);
    }
    sessionStorage.removeItem(AUTOSTART_KEY);
    // a hard chapter: its note first, and the reader decides (MVP goal 13)
    if (hard && hardNotesOn()) {
      setHolding(true);
      return;
    }
    setGrow(true);
    setOpen(true);
    // a browser that won't play unasked leaves the button to press
    void player.current?.play().catch(() => setOpen(false));
  }, [version, hard]);
  /** Three layers, each with its own level, kept per device (Rob,
   * 2026-12-08: "three layers, music, effects, narration - with volume
   * controls or toggling off"): the music and the sound of the scene on
   * unless turned down. */
  const [mix, setMix] = useState<Mix>({ voice: 1, music: 0.7, sound: 1 });
  const [bedVerse, setBedVerse] = useState(-1);
  useEffect(() => {
    setMix(readMix());
  }, []);
  function setLevel(layer: keyof Mix, v: number) {
    const m = { ...mix, [layer]: v };
    setMix(m);
    saveMix(m);
  }
  // the narrator's own volume (Safari on iPhone keeps it at full)
  useEffect(() => {
    for (const el of els.current) if (el) el.volume = mix.voice;
  }, [mix.voice, version]);
  const musicBeds = beds.filter((b) => b.clip.kind === "music");
  const soundBeds = beds.filter((b) => b.clip.kind === "sound");
  // through the countdown the bed plays on, into the next chapter, and
  // while a hard chapter's note waits on the reader
  const counting = left !== null || holding;
  const music = useSoundBed({
    kind: "music",
    beds: musicBeds,
    verse: bedVerse,
    playing: playing || counting,
    level: mix.music,
  });
  const sound = useSoundBed({
    kind: "sound",
    beds: soundBeds,
    verse: bedVerse,
    playing: playing || counting,
    level: mix.sound,
  });
  const credited = bedCredits.filter((c) => mix[c.kind] > 0);
  // the page's scene follows the reading (reading-scene.tsx): this player
  // only speaks while it plays and as it stops, so the other translation's
  // idle player stays quiet
  const told = useRef(false);
  useEffect(() => {
    const on = playing || counting;
    if (!on && !told.current) return;
    told.current = on;
    const clip = on
      ? (soundBeds.find((b) => b.from <= bedVerse && bedVerse <= b.to)?.clip
          .id ?? null)
      : null;
    const detail: ReadScene = { playing: on, verse: bedVerse, clip };
    window.dispatchEvent(new CustomEvent(READ_SCENE, { detail }));
    // soundBeds is made anew each render from beds, which do not change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, counting, bedVerse]);
  // a new piece of music names itself for a moment, beside the speaker's
  // chip (Rob, 2026-12-08: "when music changes ... say what it is and who
  // wrote it and when"); the last stays while it fades out
  const [tune, setTune] = useState<string>();
  const [tuneShown, setTuneShown] = useState<string>();
  if (tune && tune !== tuneShown) setTuneShown(tune);
  useEffect(() => {
    // a piece carried on into this chapter has already been named
    if (!music.clip || music.clip === namedTune) return;
    namedTune = music.clip;
    setTune(music.clip);
  }, [music.clip]);
  useEffect(() => {
    if (!tune) return;
    const t = window.setTimeout(() => setTune(undefined), TUNE_MS);
    return () => window.clearTimeout(t);
  }, [tune]);
  const piece = bedCredits.find((c) => c.id === tuneShown);
  /** The panel follows the story (on unless turned off; Rob, 2026-12-07:
   * "allow the user to toggle off the context panel updates"). */
  const [panelOn, setPanelOn] = useState(true);
  const panel = useRef(true);
  useEffect(() => {
    const on = localStorage.getItem(PANEL_KEY) !== "off";
    panel.current = on;
    setPanelOn(on);
  }, []);
  function togglePanel() {
    const on = !panel.current;
    panel.current = on;
    setPanelOn(on);
    shown.current.cue = "";
    if (on) localStorage.removeItem(PANEL_KEY);
    else {
      localStorage.setItem(PANEL_KEY, "off");
      for (const el of document.querySelectorAll(
        "[data-now], [data-now-focus]",
      )) {
        el.removeAttribute("data-now");
        el.removeAttribute("data-now-focus");
      }
    }
  }
  // the fade: the verse being read stays, the rest steps back
  useEffect(() => {
    const text = document
      .getElementById(`${prefix}-v${audio.verses[0]?.v ?? 1}`)
      ?.closest(".read-scripture");
    if (!text) return;
    if (open && focusOn) text.setAttribute("data-read-focus", "");
    else text.removeAttribute("data-read-focus");
    return () => text.removeAttribute("data-read-focus");
  }, [open, focusOn, prefix, audio.verses]);

  // while painted scenes run along the foot of the page the controls sit in
  // the chapter's footer bar, off the painting (Rob, 2026-12-08: "the player
  // is taking away from the scenes ... move the player to the footer")
  const look = useSceneLook();
  const ai = useAiArt();
  const [dock, setDock] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setDock(document.getElementById("read-along-dock"));
  }, []);
  const docked = open && scenes && look.scenes && ai !== "off" && !!dock;
  useEffect(() => {
    if (!docked) return;
    const root = document.documentElement;
    root.setAttribute("data-player-docked", "");
    return () => root.removeAttribute("data-player-docked");
  }, [docked]);

  // the controls sit under the text's own column, not the window's middle:
  // it moves when the panel opens beside it
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = bar.current;
    const text = document
      .getElementById(`${prefix}-v${audio.verses[0]?.v ?? 1}`)
      ?.closest(".read-scripture");
    if (!open || docked || !box || !text) return;
    const place = () => {
      const r = text.getBoundingClientRect();
      box.style.left = `${r.left}px`;
      box.style.right = `${document.documentElement.clientWidth - r.right}px`;
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(text);
    window.addEventListener("resize", place);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [open, docked, prefix, audio.verses]);

  /** Until when the reader's own scrolling holds the text still. */
  const handsOff = useRef(0);

  const lit = (name: string, range?: Range) => {
    if (paintsBoxes()) return litBoxes(name, range);
    if (range) CSS.highlights.set(name, new Highlight(range));
    else CSS.highlights.delete(name);
  };

  function follow(v: number) {
    sendNowVerse(v, "audio");
    setBedVerse(v);
    for (const el of document.querySelectorAll("[data-now-verse]"))
      el.removeAttribute("data-now-verse");
    if (v >= 0)
      document
        .getElementById(`${prefix}-v${v}`)
        ?.setAttribute("data-now-verse", "");
    for (const el of document.querySelectorAll(".now-verse[data-now]"))
      el.removeAttribute("data-now");
    if (v < 0 || !panel.current) return;
    const rows = document.querySelectorAll<HTMLElement>(
      `.now-verse[data-verses~="${v}"]`,
    );
    for (const el of rows) el.setAttribute("data-now", "");
  }

  /**
   * The panel turns to what the story is on (Rob, 2026-12-07): whoever is
   * speaking, else the verse's cue (a place, an event, an idea, the ark),
   * else the first thing the verse names.
   */
  function turnTo(v: number, key: string | undefined) {
    if (!panel.current) return;
    const at = (k: string) =>
      [
        ...document.querySelectorAll<HTMLElement>(
          `.now-verse[data-cue="${k}"]`,
        ),
      ].find((el) => el.offsetParent);
    const row =
      (key && at(key)) ??
      [
        ...document.querySelectorAll<HTMLElement>(
          `.now-verse[data-verses~="${v}"]`,
        ),
      ].find((el) => el.offsetParent);
    for (const el of document.querySelectorAll("[data-now-focus]"))
      el.removeAttribute("data-now-focus");
    if (!row) return;
    row.setAttribute("data-now", "");
    row.setAttribute("data-now-focus", "");
    // a long list's tail sits in a closed "And N more"
    const more = row.closest("details");
    if (more && !more.open) more.open = true;
    row.scrollIntoView({
      block: "nearest",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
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
      ...((known?.portrait ?? s.portrait) && {
        portrait: known?.portrait ?? s.portrait,
      }),
      ...((s.divine || known?.divine) && { divine: true }),
      ...((s.who === "lord" || s.god) && { god: true }),
    };
  }

  const tick = useEffectEvent(() => {
    const el = player.current;
    if (!el) return;
    const t = clockOf(el);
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
    const said =
      w && speech[w.v]?.find((r) => w.from >= r.start && w.from < r.end);
    const cue =
      said?.divine === "god"
        ? "god"
        : said?.who
          ? `name:${said.who}`
          : w && cues[w.v];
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
    if (w && (cue ?? "") + w.v !== shown.current.cue) {
      // a new verse with nothing cued keeps the same row if it still applies
      shown.current.cue = (cue ?? "") + w.v;
      turnTo(w.v, cue);
    }
    // keep the voice in view, unless the reader is looking elsewhere
    if (range && Date.now() > handsOff.current) {
      const r = range.getBoundingClientRect();
      const line = Math.round(r.top + window.scrollY);
      const moved = Math.abs(line - lastLine.current) > r.height / 2;
      lastLine.current = line;
      const smooth = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth";
      // a phone's open panel covers the foot of the screen: work in what's left
      const sheet =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue(
            "--sheet-h",
          ),
        ) || 0;
      const seen = window.innerHeight - sheet;
      // typewriter: each new line glides to the same height on the screen
      if (focus.current && moved)
        window.scrollTo({
          top: line - seen * 0.4,
          behavior: smooth,
        });
      // otherwise only when the line nears an edge
      else if (
        !focus.current &&
        (r.top < 120 || r.bottom > seen - (sheet ? 40 : 200))
      )
        window.scrollBy({
          top: r.top - seen * 0.3,
          behavior: smooth,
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

  // the verse menu's "Play from here"
  const onPlayFrom = useEffectEvent((e: Event) => {
    if (readTranslation() !== version) return;
    const v = (e as CustomEvent<{ v: number }>).detail?.v;
    const verse = audio.verses.find((x) => x.v >= v);
    if (!verse) return;
    setOpen(true);
    setFailed(false);
    seek(verse.start);
  });
  useEffect(() => {
    window.addEventListener(PLAY_FROM, onPlayFrom);
    return () => window.removeEventListener(PLAY_FROM, onPlayFrom);
  }, []);

  // switching to the other version stops this one's reading
  const switched = useEffectEvent(() => {
    if (readTranslation() !== version && open) close();
  });
  useEffect(() => subscribeTranslation(() => switched()), []);

  /** Leaving the page while it reads hands the reading to the mini reader
   * (src/lib/mini-reader.ts); coming back takes it back from the same word. */
  const here = useRef({ href: "", label: "" });
  /** The reading is the mini reader's now: this page's audio is played from
   * there (the page is kept, hidden, for going back), so its own handlers
   * stand aside until it is taken back. */
  const handed = useRef(false);
  const takeBack = useEffectEvent(() => {
    here.current = {
      href: location.pathname,
      label: document.title.split(" · ")[0],
    };
    const was = handed.current;
    handed.current = false;
    if (readTranslation() !== version) return;
    const at = claimFromMini(here.current.href, version);
    if (at === undefined) return;
    setOpen(true);
    setFailed(false);
    const el = player.current;
    // still reading from this page's own audio: carry on, without a break
    if (was && el && !el.paused) {
      setPlaying(true);
      shown.current.word = -2;
      return;
    }
    seek(at);
  });
  const handOn = useEffectEvent(() => {
    const el = player.current;
    if (!el || el.paused || left !== null) return;
    if (readTranslation() !== version) return;
    const [, , book, ch] = here.current.href.split("/");
    handed.current = true;
    // the music and the sound of the scene go on under the mini reader
    music.handOff();
    sound.handOff();
    // the same audio plays on: no pause, no new download
    handToMini({
      version: version as "BSB" | "KJV",
      book,
      chapter: Number(ch),
      label: here.current.label,
      href: here.current.href,
      audio,
      next,
      beds,
      at: clockOf(el),
      rate: el.playbackRate,
      el,
      part: part.current,
    });
    setOpen(false);
    setPlaying(false);
    setVoice(undefined);
    lit("read-word");
    lit("read-verse");
    follow(-1);
    shown.current = { word: -2, verse: -1, cue: "" };
  });
  useEffect(() => {
    takeBack();
    return () => handOn();
  }, []);

  // leave the page as it was
  const tidy = useEffectEvent(() => {
    lit("read-word");
    lit("read-verse");
    follow(-1);
  });
  useEffect(() => () => tidy(), []);

  function seek(ms: number) {
    const k = Math.max(
      0,
      pieces.findLastIndex((p) => p.at <= ms),
    );
    const el = toPiece(k);
    if (!el) return;
    el.currentTime = (pieces[k].start + ms - pieces[k].at) / 1000;
    heardAt.current = -1;
    handsOff.current = 0;
    shown.current.word = -2;
    // playing, the next frame shows it; a play cut short by the seek's
    // own load is not a failure
    if (el.paused)
      void el.play().catch((e: unknown) => {
        if ((e as Error)?.name !== "AbortError") setFailed(true);
      });
  }

  function start() {
    setHolding(false);
    music.prime();
    sound.prime();
    setOpen(true);
    setFailed(false);
    void player.current?.play().catch(() => setFailed(true));
  }

  // a new voice picked while reading: carry on from the same verse
  const resume = useEffectEvent(() => {
    if (startAt === undefined) return;
    music.prime();
    sound.prime();
    setOpen(true);
    const verse = audio.verses.find((v) => v.v >= startAt) ?? audio.verses[0];
    if (verse) seek(verse.start);
  });
  useEffect(() => resume(), []);

  function close() {
    player.current?.pause();
    setOpen(false);
    setVoice(undefined);
    lit("read-word");
    lit("read-verse");
    follow(-1);
    shown.current = { word: -2, verse: -1, cue: "" };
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

  function setSpeedTo(s: number) {
    setSpeed(s);
    if (player.current) player.current.playbackRate = SPEEDS[s];
  }

  /** The reading is over: finish the chapter, and count down to the next
   * one with autoplay on, else close the player. */
  function finished() {
    const done = heard.current >= audio.duration * HEARD_SHARE;
    heard.current = 0;
    heardAt.current = -1;
    setPlaying(false);
    if (next && autoplayOn()) {
      setVoice(undefined);
      setLeft(COUNTDOWN);
      sendChapterFinished("listened", done, true);
      return;
    }
    close();
    sendChapterFinished("listened", done);
  }

  /** Stop the countdown and stay on this chapter: the bar grows back. */
  function stay() {
    setLeft(null);
  }
  function goNext() {
    if (!next) return;
    setHolding(false);
    // the page to start on, so an ask no player takes up goes stale
    sessionStorage.setItem(AUTOSTART_KEY, next.href);
    music.handOff();
    sound.handOff();
    router.push(next.href);
    // the page left stays mounted, hidden, for going back: leave it closed
    setLeft(null);
    close();
  }
  const carryOn = useEffectEvent(goNext);
  useEffect(() => {
    if (left === null) return;
    const id = setTimeout(
      () => (left <= 1 ? carryOn() : setLeft(left - 1)),
      1000,
    );
    return () => clearTimeout(id);
  }, [left]);
  // Escape, or the finish card's "Try a question", stays here
  const holdOn = useEffectEvent((e: Event) => {
    if (left === null) return;
    if (e instanceof KeyboardEvent && e.key !== "Escape") return;
    stay();
  });
  useEffect(() => {
    const on = (e: Event) => holdOn(e);
    window.addEventListener("keydown", on);
    window.addEventListener(OPEN_CHECK, on);
    return () => {
      window.removeEventListener("keydown", on);
      window.removeEventListener(OPEN_CHECK, on);
    };
  }, []);

  const minutes = Math.max(1, Math.round(audio.duration / 60000));
  /** Where in the chapter's reading, from its start. */
  const at = Math.max(0, now - from);
  const done = to > from ? Math.min(1, at / (to - from)) : 0;
  return (
    <>
      {pieces.map((p, i) => {
        // only the piece playing speaks for the player
        const mine = (e: { currentTarget: HTMLAudioElement }) =>
          e.currentTarget === player.current && !handed.current;
        return (
          <audio
            key={i}
            ref={(el) => {
              // a page kept for going back drops its refs while hidden; the
              // reading is handed on from the element (handOn), so keep it
              if (!el) return;
              els.current[i] = el;
              if (i === part.current) player.current = el;
            }}
            // a windowed file starts at the chapter, past its spoken intro
            src={p.start ? `${p.src}#t=${p.start / 1000}` : p.src}
            preload="none"
            onPlay={(e) => {
              if (!mine(e)) return;
              setPlaying(true);
              stopMini();
              startedListening();
            }}
            onPause={(e) => mine(e) && setPlaying(false)}
            onTimeUpdate={(e) => mine(e) && hear()}
            onEnded={(e) => mine(e) && onward()}
            onError={(e) => mine(e) && setFailed(true)}
          />
        );
      })}
      {audio.note && (
        // the reader changes for this chapter: said where it shows, not
        // buried in the credits (Rob, 2026-12-11: "with a call out")
        <p
          role="note"
          className="mb-3 flex max-w-prose items-start gap-2 rounded-md border border-rule bg-surface-sunken px-3 py-2 type-ui-caption text-ink"
        >
          <Mic aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-muted" />
          <span>{audio.note}</span>
        </p>
      )}
      {holding && hard && (
        <HardHold
          note={hard}
          next={next?.label}
          onRead={() => {
            setGrow(true);
            start();
          }}
          onSkip={goNext}
        />
      )}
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
      {open &&
        (() => {
          const controls = (
            <div
              role="region"
              ref={bar}
              aria-label="Chapter reading"
              className={
                docked
                  ? "min-w-0"
                  : "pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-3"
              }
            >
              <div className="pointer-events-auto relative">
                <div
                  inert={left !== null}
                  className={cn(
                    "flex items-center gap-1 rounded-full border border-rule bg-surface-raised/95 py-1 pr-1.5 pl-1.5 font-ui shadow-raised backdrop-blur-sm",
                    // in the footer bar: one with it, no pill of its own
                    docked &&
                      "border-transparent bg-transparent px-0 shadow-none backdrop-blur-none",
                    // into a ring and back: the pill's sides close in to a circle
                    // its own height, its controls fading
                    "[clip-path:inset(-1rem_round_999px)] transition-[clip-path] duration-300 ease-out *:transition-opacity *:duration-200 motion-reduce:transition-none motion-reduce:*:transition-none",
                    left !== null &&
                      "[clip-path:inset(0_calc(50%-1.4375rem)_round_999px)] *:opacity-0",
                    grow &&
                      "starting:[clip-path:inset(0_calc(50%-1.4375rem)_round_999px)] *:starting:opacity-0",
                  )}
                >
                  {/* a verse at a time: chevrons, not the bar-and-triangle of a
                  track skip, which reads as "to the start" or "the next
                  chapter" (Rob, 2026-12-08) */}
                  <IconButton label="Back a verse" onClick={() => step(-1)}>
                    <ChevronLeft className="size-4" />
                  </IconButton>
                  {/* the way through the chapter, as a ring round the play
                      button (Rob, 2026-12-08); a verse is a tap away in the
                      text, so the slider went */}
                  <span
                    className="relative grid size-10 place-items-center"
                    role="progressbar"
                    aria-label="Where in the chapter"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(done * 100)}
                    aria-valuetext={`${clock(at)} of ${clock(audio.duration)}`}
                    title={`${clock(at)} of ${clock(audio.duration)}`}
                  >
                    <svg
                      aria-hidden
                      viewBox="0 0 40 40"
                      className="pointer-events-none absolute inset-0 -rotate-90"
                    >
                      <circle
                        cx="20"
                        cy="20"
                        r="18.5"
                        fill="none"
                        strokeWidth="2"
                        className="stroke-rule"
                      />
                      <circle
                        cx="20"
                        cy="20"
                        r="18.5"
                        fill="none"
                        strokeWidth="2"
                        strokeLinecap="round"
                        pathLength={100}
                        strokeDasharray={`${done * 100} 100`}
                        className="stroke-(--speech) transition-[stroke-dasharray] duration-300 ease-linear motion-reduce:transition-none"
                      />
                    </svg>
                    <IconButton
                      label={playing ? "Pause" : "Play"}
                      onClick={() =>
                        playing ? player.current?.pause() : start()
                      }
                      strong
                    >
                      {playing ? (
                        <Pause className="size-4" />
                      ) : (
                        <Play className="size-4" />
                      )}
                    </IconButton>
                  </span>
                  <IconButton label="Next verse" onClick={() => step(1)}>
                    <ChevronRight className="size-4" />
                  </IconButton>
                  {failed && (
                    <span className="px-2 type-ui-caption text-ink-muted">
                      The reading did not load.
                    </span>
                  )}
                  {(beds.length > 0 || scenes) && (
                    <SoundMix
                      look={{ weather: soundBeds.length > 0, scenes }}
                      mix={mix}
                      onLevel={setLevel}
                      music={musicBeds.length > 0}
                      sound={soundBeds.length > 0}
                      draft={bedStatus === "draft"}
                    />
                  )}
                  {/* the rest in one menu, in words (Rob, 2026-12-08: "too
                      much there ... the player be simplified") */}
                  <button
                    type="button"
                    popoverTarget="read-more"
                    style={{ anchorName: "--read-more" } as CSSProperties}
                    aria-haspopup="dialog"
                    title="More: the panel, focus, autoplay and speed"
                    className="grid size-9 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
                  >
                    <Ellipsis aria-hidden className="size-4" />
                    <span className="sr-only">More</span>
                  </button>
                  <div
                    id="read-more"
                    style={
                      {
                        positionAnchor: "--read-more",
                        left: "anchor(center)",
                      } as CSSProperties
                    }
                    popover="auto"
                    role="dialog"
                    aria-label="More for the reading"
                    className="inset-auto mb-2 w-72 translate-x-[-50%] rounded-xl border border-rule bg-surface-raised p-2 font-ui text-ink shadow-raised [bottom:anchor(top)]"
                  >
                    <MoreRow
                      on={panelOn}
                      onClick={togglePanel}
                      icon={<PanelRight aria-hidden className="size-4" />}
                      label="Panel follows along"
                      hint="Turns to who and what the story is on"
                    />
                    <MoreRow
                      on={focusOn}
                      onClick={toggleFocus}
                      icon={<TextCursorInput aria-hidden className="size-4" />}
                      label="Focus"
                      hint="Keeps the line being read in one place"
                    />
                    {next && (
                      <MoreRow
                        on={autoNext}
                        onClick={toggleAutoNext}
                        icon={<ListEnd aria-hidden className="size-4" />}
                        label="Autoplay"
                        hint="Plays the next chapter when this one ends"
                      />
                    )}
                    <div className="flex items-center justify-between gap-3 px-2 pt-2 pb-1">
                      <span className="text-sm">Speed</span>
                      <span
                        role="group"
                        aria-label="Speed"
                        className="flex rounded-full bg-surface-sunken p-0.5"
                      >
                        {ORDER.map((i) => (
                          <button
                            key={i}
                            type="button"
                            aria-pressed={speed === i}
                            onClick={() => setSpeedTo(i)}
                            className={cn(
                              "min-w-10 rounded-full px-1.5 py-1 type-ui-caption tabular-nums focus-visible:outline-2 focus-visible:outline-focus",
                              speed === i
                                ? "bg-surface-raised text-ink shadow-raised"
                                : "text-ink-muted hover:text-ink",
                            )}
                          >
                            {SPEEDS[i]}×
                          </button>
                        ))}
                      </span>
                    </div>
                  </div>
                  <IconButton label="Stop listening" onClick={close}>
                    <X className="size-4" />
                  </IconButton>
                </div>
                {left !== null && next && (
                  <Countdown left={left} label={next.label} onPause={stay} />
                )}
              </div>
            </div>
          );
          return docked ? createPortal(controls, dock) : controls;
        })()}
      {open && said && (
        // in and out with a soft fade and lift; still where motion is reduced
        <div
          aria-live="polite"
          aria-hidden={!voice}
          className={cn(
            "fixed left-3 z-40 flex max-w-[60vw] items-center gap-2.5 rounded-full border border-rule bg-surface-raised/95 py-1 pr-4 pl-1 font-ui shadow-raised backdrop-blur-sm transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none md:left-5 starting:translate-y-1.5 starting:opacity-0",
            docked ? "bottom-17" : "bottom-36 md:bottom-20",
            voice
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-1.5 opacity-0",
          )}
        >
          {/* flex, not inline: an inline box leaves a descender's gap under the portrait */}
          <span className={cn("flex shrink-0 rounded-full")}>
            {said.god ? (
              // no picture of God: the hand from the cloud
              <GodMark size={36} />
            ) : (
              <Portrait
                id={said.portrait ?? ""}
                alt=""
                size={36}
                kind={said.kind}
                variant="bust"
                speaking={!!voice}
              />
            )}
          </span>
          <span className="min-w-0">
            <span className="sr-only">Speaking: </span>
            <span
              className={cn(
                "block truncate font-reading text-base leading-tight",
                said.divine && "text-(--speech)",
              )}
            >
              {said.name}
            </span>
          </span>
        </div>
      )}
      {open && piece && (
        <div
          aria-live="polite"
          aria-hidden={!tune}
          className={cn(
            "fixed left-3 z-40 flex max-w-[60vw] items-center gap-2.5 rounded-full border border-rule bg-surface-raised/95 py-1 pr-4 pl-1 font-ui shadow-raised backdrop-blur-sm transition-[opacity,translate,bottom] duration-200 ease-out motion-reduce:transition-none md:left-5 starting:translate-y-1.5 starting:opacity-0",
            // the speaker's place, or stacked above while someone speaks
            // (Rob, 2026-12-08)
            docked
              ? voice
                ? "bottom-33"
                : "bottom-17"
              : voice
                ? "bottom-52 md:bottom-36"
                : "bottom-36 md:bottom-20",
            tune && mix.music > 0
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-1.5 opacity-0",
          )}
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-sunken text-ink-muted">
            <Music aria-hidden className="size-4" />
          </span>
          <span className="min-w-0">
            {/* no eyebrow: the note says it is music (Rob, 2026-12-08); the speaker chip's height, long names end in an ellipsis */}
            <span className="sr-only">Music: </span>
            <span className="block truncate font-reading text-base leading-tight">
              {piece.title}
            </span>
            <span className="block truncate text-xs text-ink-muted">
              {piece.credit}
              {piece.year ? `, ${piece.year}` : ""}
            </span>
          </span>
        </div>
      )}
      {open && (
        <p className="mb-5 type-ui-caption text-ink-muted">
          Read by{" "}
          {voices.length > 1 && onVoice ? (
            <select
              aria-label="Voice"
              value={audio.voice ?? voices[0].id}
              onChange={(e) => {
                const i = audio.verses.findLastIndex((v) => v.start <= now + 1);
                onVoice(
                  e.target.value,
                  playing ? audio.verses[Math.max(0, i)]?.v : undefined,
                );
              }}
              className="rounded border border-rule bg-surface-raised px-1 py-0.5 text-ink focus-visible:outline-2 focus-visible:outline-focus"
            >
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.ai ? `${v.name} (AI voice)` : v.name}
                </option>
              ))}
            </select>
          ) : audio.narrator === "Bob Souer" ? (
            <button
              type="button"
              popoverTarget="narrator-card"
              aria-haspopup="dialog"
              className="underline decoration-rule-strong underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
            >
              {audio.narrator}
            </button>
          ) : (
            audio.narrator
          )}
          {audio.ai
            ? voices.length > 1 && onVoice
              ? ", from openbible.com."
              : ", an AI voice, from openbible.com."
            : audio.source
              ? `, from ${audio.source}.`
              : " (public domain), from openbible.com."}{" "}
          Tap a verse number to hear it.
          {credited.length > 0 && (
            <>
              {" "}
              <a
                href="/sounds"
                className="underline decoration-rule-strong underline-offset-2 hover:text-ink"
              >
                Music and sound
              </a>
              {bedStatus === "draft" && (
                <span className="ml-1 rounded-sm border border-dashed border-ink-muted px-1">
                  draft
                </span>
              )}
              :{" "}
              {credited.map((c, i) => (
                <span key={c.id}>
                  {i > 0 && "; "}
                  <a
                    href={c.sourceUrl}
                    className="underline decoration-rule-strong underline-offset-2 hover:text-ink"
                  >
                    {c.title}
                  </a>
                  , {c.credit} ({c.license})
                </span>
              ))}
              .
            </>
          )}
        </p>
      )}
      {open && audio.narrator === "Bob Souer" && <NarratorCard />}
    </>
  );
}

/**
 * About the reader (Rob, 2026-12-07). Facts from bobsouer.com and a 2012
 * interview (rapmag.com); the public-domain gift from the BSB's listings.
 * No photo: his photos are his own, and the stand-in medallions are
 * biblical figures, so a plain microphone until he gives one.
 */
function NarratorCard() {
  return (
    <div
      id="narrator-card"
      popover="auto"
      role="dialog"
      aria-labelledby="narrator-card-h"
      className="context-sheet border-rule bg-surface-raised font-ui text-ink"
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden
          className="grid size-16 shrink-0 place-items-center rounded-full bg-surface-sunken text-ink-muted"
        >
          <Mic className="size-6" strokeWidth={1.5} />
        </span>
        <div className="min-w-0 flex-1">
          <h2
            id="narrator-card-h"
            className="font-reading text-xl leading-tight font-medium"
          >
            <span className="sr-only">About the reader: </span>
            Bob Souer
          </h2>
        </div>
        <SheetClose popId="narrator-card" />
      </div>
      <div className="mt-4 space-y-3 font-reading text-lg leading-snug">
        <p>
          Bob Souer is a narrator from near Pittsburgh, Pennsylvania. He worked
          in radio for about 30 years before he began telling stories full time.
        </p>
        <p>
          He mostly reads non-fiction: history, biography, science and Christian
          books. His readings have won an Audie Award and several Earphones
          Awards, two of the top honors for audiobooks.
        </p>
        <p>
          He recorded the whole Berean Standard Bible, and the reading was given
          to the public domain. That means anyone may play it, share it or build
          on it for free, which is why you can hear it here.
        </p>
      </div>
      <a
        href="https://bobsouer.com/"
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-block type-ui-caption text-ink-muted underline underline-offset-2 hover:text-ink"
      >
        More about Bob at bobsouer.com
      </a>
    </div>
  );
}

/** Around the ring: its circumference, for the stroke that runs down. */
const RING = 2 * Math.PI * 19;

/**
 * The player closed to a ring, counting down to the next chapter: the ring
 * empties over the countdown. Pause in its middle (or Escape) stops it and
 * the player grows back (Rob, 2026-12-07: "a pause control in the middle
 * instead of an X"). Where motion is reduced the ring steps down each second
 * instead of running.
 */
function Countdown({
  left,
  label,
  onPause,
}: {
  left: number;
  label: string;
  onPause: () => void;
}) {
  return (
    <div className="absolute inset-0 m-auto size-11.5 transition-opacity delay-150 duration-200 motion-reduce:transition-none starting:opacity-0">
      <button
        type="button"
        onClick={onPause}
        aria-label={`${label} starts in ${left}. Pause`}
        title={`Stay here: don't play ${label}`}
        className="grid size-full place-items-center rounded-full text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
      >
        <svg
          aria-hidden
          viewBox="0 0 46 46"
          className="absolute inset-0 -rotate-90"
        >
          <circle
            cx="23"
            cy="23"
            r="19"
            fill="none"
            strokeWidth="2.5"
            className="stroke-rule"
          />
          <circle
            cx="23"
            cy="23"
            r="19"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={RING}
            style={
              {
                "--ring": `${RING}px`,
                "--done": `${RING * (1 - left / COUNTDOWN)}px`,
              } as CSSProperties
            }
            className="stroke-ink transition-[stroke-dashoffset] duration-[5s] ease-linear [stroke-dashoffset:var(--ring)] motion-reduce:transition-none motion-reduce:[stroke-dashoffset:var(--done)] starting:[stroke-dashoffset:0]"
          />
        </svg>
        <Pause aria-hidden className="relative size-4 fill-current" />
      </button>
      <span aria-live="polite" className="sr-only">
        {label} starts in {left}.
      </span>
    </div>
  );
}

/** A switch in the player's More menu: an icon, its name, what it does. */
function MoreRow({
  on,
  onClick,
  icon,
  label,
  hint,
}: {
  on: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onClick}
      className="flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
    >
      <span className={cn("mt-0.5", on ? "text-ink" : "text-ink-muted")}>
        {icon}
      </span>
      <span className="grid flex-1">
        <span className="text-sm">{label}</span>
        <span className="type-ui-caption text-ink-muted">{hint}</span>
      </span>
      <span
        aria-hidden
        className={cn(
          "mt-1 flex h-4 w-7 shrink-0 rounded-full p-0.5 transition-colors",
          on ? "justify-end bg-ink" : "bg-ink/15",
        )}
      >
        <span className="size-3 rounded-full bg-page" />
      </span>
    </button>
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
      title={label}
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

/**
 * Autoplay has reached a hard chapter (MVP goal 13, Rob 2026-12-09): the
 * reading waits, the music and the sound of the scene play on, and the
 * chapter's note shows with the choice to hear it or go on to the next.
 * Only while the reader's "Notes on hard chapters" are on.
 */
function HardHold({
  note,
  next,
  onRead,
  onSkip,
}: {
  note: string;
  next?: string;
  onRead: () => void;
  onSkip: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus({ preventScroll: true }), []);
  return (
    <div
      role="dialog"
      aria-labelledby="hard-hold-title"
      aria-describedby="hard-hold-note"
      className="fixed inset-x-3 bottom-16 z-50 mx-auto max-w-md rounded-2xl border border-rule bg-surface-raised/95 p-4 font-ui shadow-raised backdrop-blur-sm transition-[opacity,translate] duration-300 motion-reduce:transition-none sm:bottom-20 starting:translate-y-2 starting:opacity-0"
    >
      <p id="hard-hold-title" className="type-ui-label text-ink">
        Before this chapter
      </p>
      <p id="hard-hold-note" className="mt-1.5 type-ui-caption text-ink">
        {note}{" "}
        <a
          href={HARD_STORIES_HREF}
          className="whitespace-nowrap text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
        >
          Why the Bible tells hard stories
        </a>
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          ref={first}
          type="button"
          onClick={onRead}
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-1.5 type-ui-label text-on-ink hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <Play aria-hidden className="size-3.5 fill-current" />I understand
        </button>
        {next && (
          <button
            type="button"
            onClick={onSkip}
            title={`Go on to ${next}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-rule px-4 py-1.5 type-ui-label text-ink hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-focus"
          >
            Skip to the next chapter
            <ChevronRight aria-hidden className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
