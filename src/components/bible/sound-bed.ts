"use client";
/**
 * The sound under a reading (Rob, 2026-12-08: "stream multiple audio pieces
 * at the same time during the listen ... water, storms ... to enhance the
 * listening with moods"; on unless the reader turns it off). Each stretch of
 * verses may name a loop (data/audio/beds.json); it fades in under the
 * narrator, crossfades at the next stretch, and falls quiet when the reading
 * pauses. Two layers run at once, each its own copy of this hook: music
 * and the sound of the scene (Rob, 2026-12-08: "three layers, music,
 * effects, narration - with volume controls or toggling off"). The files
 * are kept here, short and small (public/audio/beds; Rob: "we could host the
 * sound files"), each credited in data/audio/beds.json.
 *
 * The narration is not touched. The loops go through Web Audio, because
 * Safari on iPhone ignores an audio element's volume; where Web Audio is
 * missing they fall back to the element's own volume.
 */
import { createContext, useEffect, useRef, useState } from "react";
import { audioContext, setLayer, useSound } from "@/lib/sound/controller";
import { mediaUrl } from "@/lib/media";

export type BedKind = "music" | "sound";
export type BedClip = {
  id: string;
  src: string;
  gain: number;
  kind: BedKind;
  /** Its mood playlist, itself included (data/audio/moods.json). */
  list?: Omit<BedClip, "list">[];
};
export type Bed = { from: number; to: number; clip: BedClip };

/** How loud a bed sits under the voice at a gain of 1 (every clip is levelled
 * to -16 LUFS by scripts/audio/level_bed.py). */
const LEVEL = 0.4;
/** Seconds to fade in, out or across. */
const FADE = 2.5;
/** Seconds to follow a slider. */
const NUDGE = 0.15;
/** Seconds to sink under a page or a voice, or rise back (path-sound-under-deck). */
const GLIDE = 1.2;

type Track = {
  el: HTMLAudioElement;
  gain: GainNode | null;
  kind: BedKind;
  tween?: number;
};

/**
 * Kept for the page's life, not the chapter's: when autoplay carries on to
 * the next chapter the music goes on under the page change, the same piece
 * unbroken or crossfaded into the next chapter's (Rob, 2026-12-08: "have the
 * music cross fade to the music from the next chapter so there is no pause").
 */
const tracks = new Map<string, Track>();
/** The clip each layer last asked for. */
const lastClip: Partial<Record<BedKind, string>> = {};
/** Until when a layer waits for the next chapter to take it up. */
const handing: Partial<Record<BedKind, number>> = {};
/** Which player last played each layer: the chapter page or the mini
 * reader (mini-reader.tsx). A player that has stopped leaves a layer
 * another has since taken up alone. */
const owner: Partial<Record<BedKind, symbol>> = {};
/** How long the next chapter has to start before the bed fades out. */
const HANDOFF_MS = 9000;
/** How far each layer was last ducked, so a change of duck glides. */
const ducked: Partial<Record<BedKind, number>> = {};

/** Every clip played this visit, so the corner widget can carry one on. */
const known = new Map<string, BedClip>();

/** A clip played this visit, by id (the layers the controller names). */
export function knownClip(id: string | undefined) {
  return id ? known.get(id) : undefined;
}

type Carrier = (kind: BedKind, clip: BedClip) => void;
let carrier: Carrier | null = null;

/**
 * The corner widget (shell/sound-widget.tsx) takes up a layer that a page
 * lets go of while it still plays, so leaving the reader or the Path board
 * carries the sound on at the same levels (global-sound-widget, mock B)
 * rather than fading it out.
 */
export function setCarrier(fn: Carrier | null) {
  carrier = fn;
}

type Picker = (
  clips?: { music?: BedClip; sound?: BedClip },
  from?: { label: string; href?: string },
) => void;
let picker: Picker | null = null;
type LayerPicker = (kind: BedKind, clip: BedClip | undefined) => void;
let layerPicker: LayerPicker | null = null;

/** The corner widget plays the reader's own soundscape, whoever asks for it:
 * both layers at once, or one of them, the other left as it is. */
export function setPicker(fn: Picker | null, one: LayerPicker | null = null) {
  picker = fn;
  layerPicker = one;
}

/** Play these clips as the reader's pick (none given: the pick they made
 * before): the corner widget has them from here on, whatever page is next. */
export const playPick: Picker = (clips, from) => picker?.(clips, from);

/** The reader picks one layer's sound (none given: that layer goes quiet),
 * in the corner widget's panel or a step's sound menu. */
export const pickLayer: LayerPicker = (kind, clip) => layerPicker?.(kind, clip);

/** A page that plays the beds is about to give way to another that may take
 * them up (a Path stop's deck and its board): every layer playing waits for
 * it, as one chapter's bed waits for the next. */
export function handOffBeds() {
  for (const kind of ["music", "sound"] as const)
    if (lastClip[kind]) handing[kind] = Date.now() + HANDOFF_MS;
}

/** A page whose own beds are playing (a Path stop's deck): a quote's Listen
 * inside it speaks over them, ducking them, rather than bringing its own. */
export const BedsHosted = createContext(false);

/**
 * So a long stretch doesn't wear one piece thin (Rob, 2026-12-08: "we dont
 * want one song to repeat more than 3 times maybe before it fades to
 * something else ... unless the song is really long"): a piece plays at most
 * three times through and never past seven minutes in a row, counting only
 * while it is heard and carrying across chapters, then fades to the next
 * piece in its mood playlist.
 */
const MAX_PLAYS = 3;
const MAX_SECS = 420;
const TICK_SECS = 5;
/** How long each layer's current piece has been heard, in seconds. */
const heard: Partial<Record<BedKind, { id: string; secs: number }>> = {};
/** The piece standing in for a stretch's own once that has played its fill. */
const standIn: Partial<Record<BedKind, { for: string; clip: BedClip }>> = {};

/** What a layer plays for the clip its stretch names. */
function playingFor(kind: BedKind, want: BedClip | undefined) {
  const s = standIn[kind];
  return want && s?.for === want.id ? s.clip : want;
}

/** The next piece in the mood after the one playing. */
function nextInMood(want: BedClip, now: string) {
  const list = want.list ?? [];
  if (list.length < 2) return undefined;
  const i = list.findIndex((c) => c.id === now);
  const next = list[(i + 1) % list.length];
  return next.id === now ? undefined : next;
}

function track(clip: BedClip) {
  // a stand-in from a mood's list has no list of its own: keep the first seen
  if (!known.get(clip.id)?.list) known.set(clip.id, clip);
  let t = tracks.get(clip.id);
  if (t) return t;
  const ctx = audioContext();
  const el = new Audio();
  el.crossOrigin = "anonymous";
  el.loop = true;
  el.preload = "auto";
  // read through Web Audio, so the media host must send CORS headers
  el.src = mediaUrl(clip.src);
  let gain: GainNode | null = null;
  if (ctx) {
    gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(el).connect(gain);
    gain.connect(ctx.destination);
  } else el.volume = 0;
  t = { el, gain, kind: clip.kind };
  tracks.set(clip.id, t);
  return t;
}

function fade(t: Track, level: number, secs: number) {
  const { el, gain } = t;
  const ctx = gain ? audioContext() : null;
  if (level > 0 && el.paused) void el.play().catch(() => {});
  if (gain && ctx) {
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(level, now + secs);
  } else {
    cancelAnimationFrame(t.tween ?? 0);
    const from = el.volume;
    const begun = performance.now();
    const stepIt = () => {
      const k = Math.min((performance.now() - begun) / (secs * 1000), 1);
      el.volume = from + (level - from) * k;
      if (k < 1) t.tween = requestAnimationFrame(stepIt);
    };
    stepIt();
  }
  if (level === 0)
    window.setTimeout(
      () => {
        const g = t.gain?.gain.value ?? el.volume;
        if (g < 0.001) el.pause();
      },
      secs * 1000 + 100,
    );
}

/** Fade a whole layer out. */
function hush(kind: BedKind) {
  lastClip[kind] = undefined;
  setLayer(kind, undefined);
  for (const t of tracks.values()) if (t.kind === kind) fade(t, 0, FADE);
}

export function useSoundBed({
  kind,
  beds,
  verse,
  playing,
  level: slider,
  duck = 1,
  carries = true,
  take = 0,
}: {
  kind: BedKind;
  beds: Bed[];
  verse: number;
  playing: boolean;
  /** The reader's slider for this layer; 0 is off. */
  level: number;
  /** How far under the page it sits, 0 to 1 (1: as the slider says). */
  duck?: number;
  /** Leaving while it plays hands the layer to the corner widget (the
   * widget's own beds don't). */
  carries?: boolean;
  /** Changed to take the layer up again from whoever has it (the widget
   * carrying a page's sound on). */
  take?: number;
}) {
  // the app-wide mute (lib/sound/controller.ts) quiets every bed
  const muted = useSound().muted;
  const level = muted ? 0 : slider;
  // before the first verse is reached the first stretch's bed is already up
  const at = verse < 1 ? 1 : verse;
  const on = level > 0;
  const stretch =
    on && beds.length
      ? beds.find((b) => at >= b.from && at <= b.to)?.clip
      : undefined;
  // a stand-in for another stretch's piece is ignored (playingFor); a stretch
  // that comes back to a piece already rotated away from keeps the stand-in
  const [, turn] = useState(0);
  const want = playing ? playingFor(kind, stretch) : undefined;

  /** Call from the click that starts the reading: an iPhone opens audio
   * only inside a tap. */
  function prime() {
    if (on && beds.length) audioContext();
  }

  /** Autoplay is about to open the next chapter: keep the bed going for it. */
  function handOff() {
    if (lastClip[kind]) handing[kind] = Date.now() + HANDOFF_MS;
  }

  const me = useRef<symbol>(null);
  me.current ??= Symbol(kind);
  // the stretch's own clip carries its mood list, which a stand-in lacks
  const stretchRef = useRef(stretch);
  useEffect(() => {
    stretchRef.current = stretch;
  });
  const seenTake = useRef(take);

  useEffect(() => {
    const self = me.current!; // the next chapter's reading has begun: this page has the bed now
    // the widget's own beds don't take the layer back from a page that has
    // it since, on a level or mute change: only a new take (carry, pick) does
    const retake = take !== seenTake.current;
    seenTake.current = take;
    if (!carries && playing && !retake && owner[kind] && owner[kind] !== self)
      return;
    if (playing) {
      handing[kind] = undefined;
      owner[kind] = self;
    } else if ((handing[kind] ?? 0) > Date.now()) return;
    else if (owner[kind] && owner[kind] !== self) return;
    if (want) {
      audioContext();
      track(want);
    }
    // a new clip crossfades; the same clip follows the slider at once, and
    // sinks or rises more slowly when only the duck changed
    const secs =
      lastClip[kind] !== want?.id
        ? FADE
        : (ducked[kind] ?? 1) !== duck
          ? GLIDE
          : NUDGE;
    lastClip[kind] = want?.id;
    ducked[kind] = duck;
    setLayer(kind, want?.id);
    for (const [id, t] of tracks)
      if (t.kind === kind)
        fade(
          t,
          id === want?.id ? Math.min(want.gain, 1.5) * LEVEL * level * duck : 0,
          secs,
        );
    // the bed changes with the clip wanted, the slider and the duck
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want?.id, level, playing, duck, take]);

  // count how long the piece has been heard; past its fill, move on in its mood
  useEffect(() => {
    if (!stretch || !want || kind !== "music") return;
    const self = me.current;
    const id = window.setInterval(() => {
      if (owner[kind] !== self) return;
      const t = tracks.get(want.id);
      if (!t || t.el.paused) return;
      let h = heard[kind];
      if (h?.id !== want.id) h = heard[kind] = { id: want.id, secs: 0 };
      h.secs += TICK_SECS;
      const d = t.el.duration;
      const fill = Number.isFinite(d) && d > 0 ? d * MAX_PLAYS : MAX_SECS;
      if (h.secs < Math.min(fill, MAX_SECS)) return;
      const next = nextInMood(stretch, want.id);
      if (!next) return;
      standIn[kind] = { for: stretch.id, clip: next };
      turn((n) => n + 1);
    }, TICK_SECS * 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stretch?.id, want?.id, kind]);

  useEffect(
    () => () => {
      // another player has the layer now: leave it be
      if (owner[kind] && owner[kind] !== me.current) return;
      const until = handing[kind] ?? 0;
      if (until <= Date.now()) {
        // still playing as the page goes: the corner widget carries it on
        const id = lastClip[kind];
        const own = id ? known.get(id) : undefined;
        // a rotated-in piece carries the stretch's mood list on
        const list = own?.list ?? stretchRef.current?.list;
        const clip = own && (list ? { ...own, list } : own);
        if (carries && clip && carrier && owner[kind] === me.current) {
          handing[kind] = Date.now() + HANDOFF_MS;
          carrier(kind, clip);
          return;
        }
        return hush(kind);
      }
      // the next chapter takes it up, or it fades
      window.setTimeout(() => {
        if (handing[kind] === until) {
          handing[kind] = undefined;
          hush(kind);
        }
      }, until - Date.now());
    },
    [kind, carries],
  );

  return { prime, handOff, active: !!want, clip: want?.id };
}
