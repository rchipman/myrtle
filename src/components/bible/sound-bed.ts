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
import { useEffect, useRef } from "react";

export type BedKind = "music" | "sound";
export type BedClip = { id: string; src: string; gain: number; kind: BedKind };
export type Bed = { from: number; to: number; clip: BedClip };

/** How loud a bed sits under the voice at a gain of 1. */
const LEVEL = 0.32;
/** Seconds to fade in, out or across. */
const FADE = 2.5;
/** Seconds to follow a slider. */
const NUDGE = 0.15;
/** The reader's mix, kept per device: narration, music, sound, 0 to 1. */
export const MIX_KEY = "myrtle:read-mix";
/** The old on/off switch ("off" turns both layers off). */
export const BED_KEY = "myrtle:read-bed";

type Track = { el: HTMLAudioElement; gain: GainNode | null; tween?: number };

export function useSoundBed({
  beds,
  verse,
  playing,
  level,
}: {
  beds: Bed[];
  verse: number;
  playing: boolean;
  /** The reader's slider for this layer; 0 is off. */
  level: number;
}) {
  const ctx = useRef<AudioContext | null>(null);
  const tracks = useRef(new Map<string, Track>());
  // before the first verse is reached the first stretch's bed is already up
  const at = verse < 1 ? 1 : verse;
  const on = level > 0;
  const want =
    on && playing && beds.length
      ? beds.find((b) => at >= b.from && at <= b.to)?.clip
      : undefined;

  /** Call from the click that starts the reading: an iPhone opens audio
   * only inside a tap. */
  function prime() {
    if (!on || !beds.length || typeof AudioContext === "undefined") return;
    ctx.current ??= new AudioContext();
    void ctx.current.resume();
  }

  function track(clip: BedClip) {
    let t = tracks.current.get(clip.id);
    if (t) return t;
    const el = new Audio();
    el.crossOrigin = "anonymous";
    el.loop = true;
    el.preload = "auto";
    el.src = clip.src;
    let gain: GainNode | null = null;
    if (ctx.current) {
      gain = ctx.current.createGain();
      gain.gain.value = 0;
      ctx.current.createMediaElementSource(el).connect(gain);
      gain.connect(ctx.current.destination);
    } else el.volume = 0;
    t = { el, gain };
    tracks.current.set(clip.id, t);
    return t;
  }

  function fade(t: Track, level: number, secs: number) {
    const { el, gain } = t;
    if (level > 0 && el.paused) void el.play().catch(() => {});
    if (gain && ctx.current) {
      const now = ctx.current.currentTime;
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

  const last = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (want) {
      ctx.current ??=
        typeof AudioContext === "undefined" ? null : new AudioContext();
      void ctx.current?.resume();
      track(want);
    }
    // a new clip crossfades; the same clip follows the slider at once
    const secs = last.current === want?.id ? NUDGE : FADE;
    last.current = want?.id;
    for (const [id, t] of tracks.current)
      fade(
        t,
        id === want?.id ? Math.min(want.gain, 1.5) * LEVEL * level : 0,
        secs,
      );
    // the bed changes with the clip wanted and the slider, nothing else
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [want?.id, level]);

  useEffect(() => {
    const all = tracks.current;
    return () => {
      for (const t of all.values()) {
        t.el.pause();
        t.el.removeAttribute("src");
      }
      all.clear();
      void ctx.current?.close();
      ctx.current = null;
    };
  }, []);

  return { prime, active: !!want, clip: want?.id };
}
