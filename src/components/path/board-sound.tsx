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
 *
 * Under a stop's idea deck (path-sound-under-deck; Rob, 2026-12-18: "so it
 * all flows together") the same beds carry on: the board hands them to the
 * stop's page and the page back to the board, so the piece never breaks.
 * Under the deck they sit at half, so reading wins, and lower still while a
 * voice speaks (the stop's narrator, a quote's Listen, any player on the
 * controller); back on the board they rise to full.
 */
import { useEffect, useState } from "react";
import {
  handOffBeds,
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

/** Under the deck: half, so the reading wins. */
export const UNDER_DECK = 0.5;
/** Under the deck while a voice speaks. */
export const UNDER_VOICE = 0.3;

const one = (clip?: BedClip): Bed[] => (clip ? [{ from: 1, to: 1, clip }] : []);

/** A Path page: the board (/path, /paths/<id>) or a stop (/path/<stop>). */
const onPath = (p: string) =>
  p === "/path" || p.startsWith("/path/") || p.startsWith("/paths/");

/** `deck`: the stop's page, where the beds sit under the reading. */
export function useBoardSound(sound: StopSound | undefined, deck = false) {
  const { mix, now, layers } = soundCtl.useSound();
  const [started, setStarted] = useState(false);
  // beds already playing as the page shows (the board or a stop before it,
  // after the reader's tap): carry them on. Next keeps a page it leaves
  // mounted but hidden, so this is checked whenever the page shows, not only
  // when it is made.
  if (!started && (layers.music || layers.sound)) setStarted(true);

  // Leaving for the board or the next stop, the beds wait for that page to
  // take them up rather than fade (declared before the beds, so it runs
  // before they let go). The address has already changed by then.
  useEffect(
    () => () => {
      if (onPath(location.pathname)) handOffBeds();
    },
    [],
  );

  const duck = !deck ? 1 : now?.playing ? UNDER_VOICE : UNDER_DECK;
  const music = useSoundBed({
    kind: "music",
    beds: one(sound?.music),
    verse: 1,
    playing: started,
    level: mix.music,
    duck,
  });
  const scene = useSoundBed({
    kind: "sound",
    beds: one(sound?.scene),
    verse: 1,
    playing: started,
    level: mix.sound,
    duck,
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

export type BoardSound = ReturnType<typeof useBoardSound>;
