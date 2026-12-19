"use client";
/**
 * The Path board's sound (path-board-sound, mock A): each stop plays the
 * music and the sound of the scene its first verse plays under in Read
 * (stopSound), through the reader's own beds (useSoundBed), so a stop's
 * pieces fade into the next stop's over 2.5 seconds and the same piece
 * carries on unbroken. The levels are the app's one sound controller's
 * (lib/sound/controller.ts), the reader's own;
 * browsers only start sound after a tap, so it begins on the reader's first
 * move along the road (start) or first touch of a level.
 */
import { useEffect, useState } from "react";
import {
  useSoundBed,
  type Bed,
  type BedClip,
} from "@/components/bible/sound-bed";
import type { Mix } from "@/components/bible/sound-mix";
import * as soundCtl from "@/lib/sound/controller";
import type { StopSound } from "@/lib/content/path-stops";
import type { Piece } from "@/components/bible/music-note";

/** How long a new piece of music names itself (as in Read). */
const TUNE_MS = 7000;

const one = (clip?: BedClip): Bed[] => (clip ? [{ from: 1, to: 1, clip }] : []);

/** `paused`: a stop's narration is paused, so its beds fall quiet with it
 * (the board never pauses). */
export function useBoardSound(sound: StopSound | undefined, paused = false) {
  const mix = soundCtl.useSound().mix;
  const [started, setStarted] = useState(false);

  const music = useSoundBed({
    kind: "music",
    beds: one(sound?.music),
    verse: 1,
    playing: started && !paused,
    level: mix.music,
  });
  const scene = useSoundBed({
    kind: "sound",
    beds: one(sound?.scene),
    verse: 1,
    playing: started && !paused,
    level: mix.sound,
  });

  /** Call from a tap: an iPhone opens audio only inside one. */
  function start() {
    if (started) return;
    music.prime();
    scene.prime();
    setStarted(true);
  }

  function setLevel(layer: keyof Mix, v: number) {
    soundCtl.setLevel(layer, v);
    start();
  }

  // a new piece names itself for a moment; the last stays while it fades
  // (the piece is kept per clip, so a stop that carries it on says nothing)
  const [tune, setTune] = useState<string>();
  const [named, setNamed] = useState<Piece>();
  const [last, setLast] = useState<string>();
  if (music.clip !== last) {
    setLast(music.clip);
    const piece = music.clip && sound?.pieces?.[music.clip];
    if (piece) {
      setNamed(piece);
      setTune(music.clip);
    }
  }
  useEffect(() => {
    if (!tune) return;
    const t = window.setTimeout(() => setTune(undefined), TUNE_MS);
    return () => window.clearTimeout(t);
  }, [tune]);

  return {
    mix,
    /** Keep the beds going for the next stop's page. */
    handOff: () => {
      music.handOff();
      scene.handOff();
    },
    setLevel,
    start,
    started,
    /** The note's piece and whether it shows now. */
    note: named && { piece: named, shown: !!tune && mix.music > 0 },
    music: !!sound?.music,
    scene: !!sound?.scene,
    draft: !!sound?.draft,
  };
}
