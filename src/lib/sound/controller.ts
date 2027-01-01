"use client";
/**
 * The one sound controller for the whole app (global-sound-widget; Rob,
 * 2026-12-18: "the sound management is always talking to the same
 * underlying controller"). Any page may draw its own sound controls (the
 * reader's player and mixer, a Path stop, the mini reader, a quote's
 * Listen), but none of them owns audio state: every level, the mute, what is
 * playing and the queue live here, kept for the whole visit across page
 * changes, so a reader's levels set in one place are the levels everywhere.
 *
 * - The mix: narration, music and the sound of the scene, 0 to 1, kept per
 *   device. `level()` is what a layer should play at now (0 while muted).
 * - One AudioContext for the app (an iPhone opens audio only inside a tap,
 *   once): the beds (sound-bed.ts) and the made sounds (page and card
 *   turns) all play through it.
 * - Now playing: the player that is speaking (the chapter page, the mini
 *   reader, a quote, a Path stop) claims the controller with its own play
 *   and pause, so a control anywhere (the corner widget, when it is built)
 *   can pause or go on with whatever plays.
 * - The layers: the music and scene clips the beds are playing.
 * - A queue: a list of things to hear in order (the Whole Story's stops,
 *   chapters read on), each with the page that plays it.
 * - Page controls: a page that draws its own sound controls registers them
 *   while they are on screen; the corner widget steps aside meanwhile.
 */
import { useEffect, useSyncExternalStore, type RefObject } from "react";

export type Mix = { voice: number; music: number; sound: number };
export type Layer = keyof Mix;

/** Who is speaking: each kind of player that claims the controller. */
export type Source =
  "reader" | "mini" | "quote" | "path" | "dive" | "idea" | "library";

export type Player = {
  source: Source;
  /** What is playing, as a reader would name it ("Genesis 1"). */
  label: string;
  /** The page it belongs to. */
  href?: string;
  play: () => void;
  pause: () => void;
  next?: () => void;
  prev?: () => void;
};

export type QueueItem = { id: string; label: string; href?: string };

/**
 * Who plays the beds when no voice leads them: the Path board (a stop's
 * music and scene) or the corner widget carrying a page's sound on. The
 * widget's play and pause reach them through it.
 */
export type BedsPlayer = {
  /** What the beds play under, as the widget says it ("Stop 1"). */
  label: string;
  href?: string;
  play: () => void;
  pause: () => void;
  /** The widget put its pill away (closed, or long paused): forget the
   * reader's pause, so the page's own moves may start the beds again. */
  dismiss?: () => void;
};

/** The switches for what the scene shows (weather, painted scenes) that
 * mean something on this page; the widget draws them for a page that has
 * no mixer of its own. */
export type Look = { weather?: boolean; scenes?: boolean };

export type SoundState = {
  mix: Mix;
  muted: boolean;
  /** The player that last claimed the controller, and whether it plays. */
  now?: { source: Source; label: string; href?: string; playing: boolean };
  /** The clip each bed layer is playing (data/audio/beds.json ids). */
  layers: { music?: string; sound?: string };
  queue: { items: QueueItem[]; at: number };
  /** How many page sound controls are on screen now. */
  controls: number;
  /** Who plays the beds, and whether they play. */
  beds?: { label: string; href?: string; playing: boolean };
  /** The scene switches this page offers, if any. */
  look?: Look;
  /** Pause all is on: everything waits until something plays again. */
  held?: boolean;
  /** "Let Paths choose the sound": a Path's board and steps play their own
   * beds, in place of what the reader picked (on unless turned off). */
  paths: boolean;
  /** The reader picked a soundscape of their own this visit. */
  picked?: boolean;
  /** The clips the corner widget holds (the reader's pick, or a page's sound
   * carried on), playing or paused. */
  mine?: { music?: string; sound?: string };
};

export const DEFAULT_MIX: Mix = { voice: 1, music: 0.7, sound: 1 };
/** The mix, kept per device: narration, music, sound, 0 to 1. */
export const MIX_KEY = "myrtle:read-mix";
/** The old on/off switch for the beds ("off" turns both layers off). */
export const BED_KEY = "myrtle:read-bed";
/** The mute, kept per device. */
export const MUTE_KEY = "myrtle:sound-muted";
/** "Let Paths choose the sound", kept per device: "off", or not there. */
export const PATHS_KEY = "myrtle:sound-paths";

const SERVER: SoundState = {
  mix: DEFAULT_MIX,
  muted: false,
  paths: true,
  layers: {},
  queue: { items: [], at: 0 },
  controls: 0,
};

let state: SoundState | null = null;
const listeners = new Set<() => void>();

function readKept(): { mix: Mix; muted: boolean; paths: boolean } {
  let mix = DEFAULT_MIX;
  let muted = false;
  let paths = true;
  try {
    const kept = JSON.parse(
      localStorage.getItem(MIX_KEY) ?? "null",
    ) as Partial<Mix> | null;
    if (kept) mix = { ...DEFAULT_MIX, ...kept };
    // the earlier on/off switch, turned off, keeps both layers off
    else if (localStorage.getItem(BED_KEY) === "off")
      mix = { ...DEFAULT_MIX, music: 0, sound: 0 };
    muted = localStorage.getItem(MUTE_KEY) === "on";
    paths = localStorage.getItem(PATHS_KEY) !== "off";
  } catch {}
  return { mix, muted, paths };
}

/** The controller's state now (the defaults on the server). */
export function getSound(): SoundState {
  if (typeof window === "undefined") return SERVER;
  if (!state) {
    state = { ...SERVER, ...readKept() };
    // levels changed in another tab reach this one too
    if (typeof window.addEventListener === "function")
      window.addEventListener("storage", (e) => {
        if (
          e.key === null ||
          [MIX_KEY, BED_KEY, MUTE_KEY, PATHS_KEY].includes(e.key)
        )
          update(readKept());
      });
  }
  return state;
}

function update(change: Partial<SoundState>) {
  state = { ...getSound(), ...change };
  for (const l of listeners) l();
}

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** The controller's state, kept in step: the server and the first render
 * see the defaults, then the reader's own levels. */
export function useSound(): SoundState {
  return useSyncExternalStore(subscribe, getSound, () => SERVER);
}

// ---- the mix ----

export function setLevel(layer: Layer, v: number) {
  const mix = { ...getSound().mix, [layer]: v };
  try {
    localStorage.setItem(MIX_KEY, JSON.stringify(mix));
    localStorage.removeItem(BED_KEY);
  } catch {}
  // turning a layer up is a wish to hear it: the mute lifts
  update(v > 0 ? { mix, muted: false } : { mix });
  if (v > 0) keepMute(false);
}

export function setMuted(muted: boolean) {
  keepMute(muted);
  update({ muted });
}

function keepMute(muted: boolean) {
  try {
    if (muted) localStorage.setItem(MUTE_KEY, "on");
    else localStorage.removeItem(MUTE_KEY);
  } catch {}
}

/** What a layer plays at now: its level, or 0 while muted. */
export function level(layer: Layer, s: SoundState = getSound()) {
  return s.muted ? 0 : s.mix[layer];
}

// ---- whose sound a Path plays under ----

/** Turn "Let Paths choose the sound" on or off. */
export function setPathsChoose(paths: boolean) {
  try {
    if (paths) localStorage.removeItem(PATHS_KEY);
    else localStorage.setItem(PATHS_KEY, "off");
  } catch {}
  update({ paths });
}

/** The reader picked a soundscape, or turned off all they had picked. */
export function setPicked(picked: boolean) {
  update({ picked });
}

/** The corner widget says which clips it holds, playing or paused. */
export function setMine(mine: SoundState["mine"]) {
  update({ mine });
}

/**
 * The clip a layer's list marks as the one chosen: what plays, or, with the
 * Path's own sound off, what the reader's pick holds while it is paused or
 * its level is down.
 */
export function chosen(
  layer: "music" | "sound",
  s: SoundState = getSound(),
): string | undefined {
  return s.layers[layer] ?? (s.paths ? undefined : s.mine?.[layer]);
}

/**
 * Whose sound plays on a Path (sound-widget-page-switch): the Path's own,
 * the reader's pick, or nobody's until the reader plays something. Every
 * Path page asks this before it starts its beds or replaces what plays.
 */
export function pathSound(
  s: SoundState = getSound(),
): "path" | "pick" | "silent" {
  return s.paths ? "path" : s.picked ? "pick" : "silent";
}

// ---- one audio context ----

let ctx: AudioContext | null = null;

/** The app's one AudioContext, woken: call it inside a tap the first time. */
export function audioContext() {
  if (typeof AudioContext === "undefined") return null;
  if (!ctx) {
    ctx = new AudioContext();
    keepAlive(ctx);
  }
  void ctx.resume();
  return ctx;
}

/** Is a voice or a bed meant to be playing: if so, a context that isn't
 * running is wrong. */
const wantsSound = () => {
  const s = getSound();
  // a stop's own beds under its deck are not claimed (useBoardSound), but
  // their layers are set: sound is meant while a layer plays, unless paused
  // all
  return (
    !s.held &&
    (!!s.now?.playing ||
      !!s.beds?.playing ||
      !!s.layers.music ||
      !!s.layers.sound)
  );
};

/**
 * Wake a context that stopped while sound should play (sound-beds-screen-
 * lock). iOS interrupts or suspends Web Audio when the screen locks or the
 * page goes to the background, while the narration (a plain audio element)
 * plays on: the beds went quiet and stayed so. Called on the context's own
 * state change and when the page is hidden or shown.
 */
export function resumeWhenNeeded(c: Pick<AudioContext, "state" | "resume">) {
  if ((c.state as string) !== "running" && wantsSound())
    void c.resume().catch(() => {});
}

/**
 * Tell Safari the page plays media (Audio Session API, where it has it), so
 * its Web Audio goes on under a locked screen like a media app's, and wake
 * the context whenever it stops while sound should play.
 */
function keepAlive(c: AudioContext) {
  const session = (navigator as { audioSession?: { type: string } })
    .audioSession;
  if (session && session.type !== "playback") {
    try {
      session.type = "playback";
    } catch {}
  }
  const wake = () => resumeWhenNeeded(c);
  c.addEventListener("statechange", wake);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("pageshow", wake);
}

// ---- now playing ----

let current: Player | null = null;

/**
 * A player starts speaking: it is now what the controller's play and pause
 * reach. Returns the release, for when it stops for good (leaving the page,
 * the mini reader closing); a release by a player that has since been
 * replaced does nothing.
 */
export function claim(p: Player, playing = true) {
  current = p;
  if (playing) unhold();
  update({
    now: { source: p.source, label: p.label, href: p.href, playing },
  });
  return () => release(p);
}

export function release(p: Player) {
  if (current !== p) return;
  current = null;
  update({ now: undefined });
}

/** The player tells the controller it played or paused on its own. */
export function playing(p: Player, on: boolean) {
  if (current !== p) return;
  if (on) unhold();
  const now = getSound().now;
  if (now && now.playing !== on) update({ now: { ...now, playing: on } });
}

/** Play or pause whatever has the controller. */
export function toggle() {
  const now = getSound().now;
  if (!current || !now) return;
  if (now.playing) current.pause();
  else {
    unhold();
    current.play();
  }
}

// ---- the bed layers ----

export function setLayer(kind: "music" | "sound", clip: string | undefined) {
  const layers = getSound().layers;
  if (layers[kind] === clip) return;
  update({ layers: { ...layers, [kind]: clip } });
}

// ---- who plays the beds ----

let bedsBy: BedsPlayer | null = null;

/** A page (or the widget) plays the beds now; returns the release. */
export function claimBeds(p: BedsPlayer, on = true) {
  bedsBy = p;
  if (on) unhold();
  update({ beds: { label: p.label, href: p.href, playing: on } });
  return () => releaseBeds(p);
}

/** Whether this player is the one the pill drives now. */
export function ownsBeds(p: BedsPlayer) {
  return bedsBy === p;
}

export function releaseBeds(p: BedsPlayer) {
  if (bedsBy !== p) return;
  bedsBy = null;
  update({ beds: undefined });
}

/** The beds' player says they began or stopped (or took a new label). */
export function bedsPlaying(p: BedsPlayer, on: boolean) {
  if (bedsBy !== p) return;
  if (on) unhold();
  const b = getSound().beds;
  if (b && (b.playing !== on || b.label !== p.label))
    update({ beds: { label: p.label, href: p.href, playing: on } });
}

/** The widget's pill went away: the beds' player may start afresh. */
export function dismissBeds() {
  bedsBy?.dismiss?.();
}

/** Play or pause the beds. */
export function toggleBeds() {
  const b = getSound().beds;
  if (!bedsBy || !b) return;
  if (b.playing) bedsBy.pause();
  else {
    unhold();
    bedsBy.play();
  }
}

// ---- everything at once ----

/** What Pause all stopped through its players, so Play brings back that. */
let heldPlayers: { voice: boolean; beds: boolean } | null = null;

/** Pause all (sound-popover-pause-all): the voice and the beds stop
 * together, every level kept where it was. The beds no player leads (a
 * stop's, under its deck) wait on `held`. */
export function pauseAll() {
  const s = getSound();
  const voice = !!(current && s.now?.playing);
  const beds = !!(bedsBy && s.beds?.playing);
  heldPlayers = { voice, beds };
  update({ held: true });
  if (voice) current!.pause();
  if (beds) bedsBy!.pause();
}

/** Play after Pause all: what it stopped goes on from its place, the held
 * beds with it. */
export function playAll() {
  const want = heldPlayers ?? { voice: !!current, beds: !!bedsBy };
  heldPlayers = null;
  update({ held: false });
  if (want.voice && current && !getSound().now?.playing) current.play();
  if (want.beds && bedsBy && !getSound().beds?.playing) bedsBy.play();
}

/** Anything played again ends a Pause all. */
function unhold() {
  if (!getSound().held) return;
  heldPlayers = null;
  update({ held: false });
}

// ---- the scene switches a page offers ----

/** While mounted, the widget offers this page's scene switches. */
export function useLook(look: Look | undefined) {
  const weather = !!look?.weather;
  const scenes = !!look?.scenes;
  useEffect(() => {
    if (!weather && !scenes) return;
    update({ look: { weather, scenes } });
    return () => update({ look: undefined });
  }, [weather, scenes]);
}

// ---- the queue ----

let goTo: ((item: QueueItem, i: number) => void) | null = null;

/** Set what plays in order, and how to go to one of them (open its page,
 * start its reading). */
export function setQueue(
  items: QueueItem[],
  at: number,
  go: (item: QueueItem, i: number) => void,
) {
  goTo = go;
  update({ queue: { items, at } });
}

/** The queue's place moved by its player (a stop finished, a chapter read on). */
export function queueAt(i: number) {
  const q = getSound().queue;
  if (i === q.at || i < 0 || i >= q.items.length) return;
  update({ queue: { ...q, at: i } });
}

/** Go on (+1) or back (-1) in the queue; false at either end. */
export function step(by: 1 | -1) {
  const q = getSound().queue;
  const i = q.at + by;
  const item = q.items[i];
  if (!item || !goTo) return false;
  update({ queue: { ...q, at: i } });
  goTo(item, i);
  return true;
}

export function clearQueue() {
  goTo = null;
  update({ queue: { items: [], at: 0 } });
}

// ---- page controls ----

/** A page's own sound controls are on screen: the widget steps aside. */
export function showControls() {
  update({ controls: getSound().controls + 1 });
  let done = false;
  return () => {
    if (done) return;
    done = true;
    update({ controls: Math.max(0, getSound().controls - 1) });
  };
}

/**
 * Register a page's sound controls with the controller while they are
 * mounted, and, given their element, only while it is in view (scrolled
 * away, the widget comes back).
 */
export function useOwnControls(
  ref?: RefObject<Element | null>,
  on: boolean = true,
  /** Anything that swaps the element under the ref (the reader docking). */
  moved?: unknown,
) {
  useEffect(() => {
    if (!on) return;
    const el = ref?.current;
    if (!el || typeof IntersectionObserver === "undefined")
      return showControls();
    let hide: (() => void) | null = null;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) hide ??= showControls();
      else {
        hide?.();
        hide = null;
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      hide?.();
    };
  }, [ref, on, moved]);
}

/** For tests: forget everything. */
export function resetSound() {
  state = null;
  current = null;
  bedsBy = null;
  goTo = null;
  heldPlayers = null;
  listeners.clear();
}
