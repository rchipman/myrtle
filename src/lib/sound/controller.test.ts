import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BED_KEY,
  MIX_KEY,
  MUTE_KEY,
  PATHS_KEY,
  bedsPlaying,
  chosen,
  claim,
  claimBeds,
  ownsBeds,
  pathSound,
  releaseBeds,
  resumeWhenNeeded,
  toggleBeds,
  getSound,
  level,
  pauseAll,
  playAll,
  playing,
  queueAt,
  release,
  resetSound,
  setLayer,
  setLevel,
  setMine,
  setMuted,
  setPathsChoose,
  setPicked,
  setQueue,
  showControls,
  step,
  subscribe,
  toggle,
  type Player,
} from "./controller";

// the browser's window and storage, in node
const kept = new Map<string, string>();
vi.stubGlobal("window", globalThis);
vi.stubGlobal("localStorage", {
  getItem: (k: string) => kept.get(k) ?? null,
  setItem: (k: string, v: string) => void kept.set(k, String(v)),
  removeItem: (k: string) => void kept.delete(k),
  clear: () => kept.clear(),
});

beforeEach(() => {
  localStorage.clear();
  resetSound();
});

const player = (over: Partial<Player> = {}): Player => ({
  source: "reader",
  label: "Genesis 1",
  href: "/bible/genesis/1",
  play: vi.fn(),
  pause: vi.fn(),
  ...over,
});

describe("whose sound a Path plays (Let Paths choose the sound)", () => {
  it("is the Path's by default, over the reader's pick", () => {
    expect(pathSound()).toBe("path");
    setPicked(true);
    expect(pathSound()).toBe("path");
  });
  it("off, with a pick, is the reader's", () => {
    setPicked(true);
    setPathsChoose(false);
    expect(pathSound()).toBe("pick");
  });
  it("off, with nothing picked, is nobody's", () => {
    setPathsChoose(false);
    expect(pathSound()).toBe("silent");
    // a pick turned off again is no pick
    setPicked(true);
    setPicked(false);
    expect(pathSound()).toBe("silent");
  });
  it("is kept on the device, and on is the default again", () => {
    setPathsChoose(false);
    expect(localStorage.getItem(PATHS_KEY)).toBe("off");
    resetSound();
    expect(getSound().paths).toBe(false);
    setPathsChoose(true);
    expect(localStorage.getItem(PATHS_KEY)).toBeNull();
  });
  it("tells every view at once", () => {
    const seen: boolean[] = [];
    subscribe(() => seen.push(getSound().paths));
    subscribe(() => seen.push(getSound().paths));
    setPathsChoose(false);
    expect(seen).toEqual([false, false]);
  });
});

describe("what is chosen for a layer (sound-widget-page-switch)", () => {
  it("is what plays, whoever chose it", () => {
    setMine({ music: "grief" });
    setLayer("music", "stop.mp3");
    expect(chosen("music")).toBe("stop.mp3");
  });
  it("is the reader's own pick while it is paused, with the switch off", () => {
    setMine({ music: "grief", sound: "rain" });
    setPathsChoose(false);
    setLayer("music", undefined);
    expect(chosen("music")).toBe("grief");
    expect(chosen("sound")).toBe("rain");
    setMine({});
    expect(chosen("music")).toBeUndefined();
  });
  it("is not the held pick while the Path chooses", () => {
    setMine({ sound: "rain" });
    setPathsChoose(true);
    expect(chosen("sound")).toBeUndefined();
  });
});

describe("the mix", () => {
  it("starts from the kept levels", () => {
    localStorage.setItem(MIX_KEY, JSON.stringify({ music: 0.2 }));
    expect(getSound().mix).toEqual({ voice: 1, music: 0.2, sound: 1 });
  });

  it("keeps the old beds-off switch", () => {
    localStorage.setItem(BED_KEY, "off");
    expect(getSound().mix).toMatchObject({ music: 0, sound: 0 });
  });

  it("saves a level and tells every view", () => {
    const heard = vi.fn();
    subscribe(heard);
    setLevel("sound", 0.4);
    expect(getSound().mix.sound).toBe(0.4);
    expect(JSON.parse(localStorage.getItem(MIX_KEY)!).sound).toBe(0.4);
    expect(heard).toHaveBeenCalled();
  });

  it("mutes every layer, and a layer turned up lifts the mute", () => {
    setMuted(true);
    expect(level("music")).toBe(0);
    expect(localStorage.getItem(MUTE_KEY)).toBe("on");
    setLevel("music", 0.5);
    expect(getSound().muted).toBe(false);
    expect(level("music")).toBe(0.5);
    expect(localStorage.getItem(MUTE_KEY)).toBeNull();
  });

  it("follows levels changed in another tab", () => {
    let heard: ((e: { key: string | null }) => void) | undefined;
    vi.stubGlobal("addEventListener", (_: string, fn: typeof heard) => {
      heard = fn;
    });
    getSound();
    localStorage.setItem(MIX_KEY, JSON.stringify({ sound: 0 }));
    localStorage.setItem(MUTE_KEY, "on");
    heard?.({ key: MIX_KEY });
    expect(getSound()).toMatchObject({ muted: true, mix: { sound: 0 } });
  });
});

describe("now playing", () => {
  it("plays or pauses whatever claimed it last", () => {
    const reader = player();
    claim(reader);
    toggle();
    expect(reader.pause).toHaveBeenCalled();
    playing(reader, false);
    toggle();
    expect(reader.play).toHaveBeenCalled();
  });

  it("hands over without the old player's release clearing the new one", () => {
    const reader = player();
    const mini = player({ source: "mini" });
    claim(reader);
    claim(mini);
    release(reader);
    expect(getSound().now?.source).toBe("mini");
    playing(reader, false);
    expect(getSound().now?.playing).toBe(true);
    release(mini);
    expect(getSound().now).toBeUndefined();
  });

  it("knows the clip each layer plays", () => {
    setLayer("music", "lyre");
    expect(getSound().layers).toEqual({ music: "lyre" });
  });
});

describe("the queue", () => {
  it("goes on and back through its items, and stops at the ends", () => {
    const go = vi.fn();
    const items = ["a", "b", "c"].map((id) => ({ id, label: id }));
    setQueue(items, 0, go);
    expect(step(-1)).toBe(false);
    expect(step(1)).toBe(true);
    expect(go).toHaveBeenLastCalledWith(items[1], 1);
    queueAt(2);
    expect(step(1)).toBe(false);
    expect(getSound().queue.at).toBe(2);
  });
});

describe("page controls", () => {
  it("counts the controls on screen, each let go once", () => {
    const a = showControls();
    const b = showControls();
    expect(getSound().controls).toBe(2);
    a();
    a();
    expect(getSound().controls).toBe(1);
    b();
    expect(getSound().controls).toBe(0);
  });
});

describe("who plays the beds", () => {
  const beds = (label: string) => ({
    label,
    href: "/path",
    play: vi.fn(),
    pause: vi.fn(),
  });
  it("the widget's play and pause reach whoever plays the beds", () => {
    const board = beds("Stop 1");
    claimBeds(board, true);
    expect(getSound().beds).toEqual({
      label: "Stop 1",
      href: "/path",
      playing: true,
    });
    toggleBeds();
    expect(board.pause).toHaveBeenCalledOnce();
    bedsPlaying(board, false);
    toggleBeds();
    expect(board.play).toHaveBeenCalledOnce();
  });
  it("a new player takes the beds; the old one's release does nothing", () => {
    const board = beds("Stop 1");
    const widget = beds("Genesis 1");
    const letBoardGo = claimBeds(board);
    claimBeds(widget);
    letBoardGo();
    bedsPlaying(board, false);
    expect(getSound().beds?.label).toBe("Genesis 1");
    expect(getSound().beds?.playing).toBe(true);
    releaseBeds(widget);
    expect(getSound().beds).toBeUndefined();
  });
  it("a player knows whether the pill is still its own", () => {
    const board = beds("Stop 1");
    const widget = beds("Genesis 1");
    claimBeds(board);
    expect(ownsBeds(board)).toBe(true);
    claimBeds(widget);
    expect(ownsBeds(board)).toBe(false);
    claimBeds(board);
    expect(ownsBeds(board)).toBe(true);
  });
  it("a new label goes with the next word from its player", () => {
    const board = beds("Stop 1");
    claimBeds(board);
    board.label = "Stop 2";
    bedsPlaying(board, true);
    expect(getSound().beds?.label).toBe("Stop 2");
  });
});

describe("Pause all (sound-popover-pause-all)", () => {
  const beds = () => ({ label: "Stop 1", play: vi.fn(), pause: vi.fn() });

  it("pauses the voice and the beds together, levels kept, and Play brings both back", () => {
    setLevel("music", 0.4);
    const stop = player({ source: "path" });
    const bed = beds();
    claim(stop);
    claimBeds(bed);
    pauseAll();
    expect(stop.pause).toHaveBeenCalled();
    expect(bed.pause).toHaveBeenCalled();
    // the beds no player leads wait on it too
    expect(getSound().held).toBe(true);
    playing(stop, false);
    bedsPlaying(bed, false);
    expect(getSound().mix).toEqual({ voice: 1, music: 0.4, sound: 1 });
    playAll();
    expect(getSound().held).toBe(false);
    expect(stop.play).toHaveBeenCalled();
    expect(bed.play).toHaveBeenCalled();
  });

  it("brings back only what it paused", () => {
    const stop = player({ source: "path" });
    const bed = beds();
    claim(stop);
    playing(stop, false);
    claimBeds(bed);
    pauseAll();
    expect(stop.pause).not.toHaveBeenCalled();
    bedsPlaying(bed, false);
    playAll();
    expect(stop.play).not.toHaveBeenCalled();
    expect(bed.play).toHaveBeenCalled();
  });

  it("ends when anything plays again (the foot bar's Play)", () => {
    const stop = player({ source: "path" });
    claim(stop);
    pauseAll();
    playing(stop, false);
    expect(getSound().held).toBe(true);
    playing(stop, true);
    expect(getSound().held).toBe(false);
  });

  it("ends when the widget plays the beds again, or claims them playing", () => {
    const bed = beds();
    claimBeds(bed);
    pauseAll();
    bedsPlaying(bed, false);
    toggleBeds();
    expect(getSound().held).toBe(false);
    expect(bed.play).toHaveBeenCalled();
    pauseAll();
    claimBeds(beds(), false);
    expect(getSound().held).toBe(true);
    claimBeds(beds(), true);
    expect(getSound().held).toBe(false);
  });
});

describe("the audio context keeps going under a locked screen (sound-beds-screen-lock)", () => {
  const stub = (state: string) => ({
    state,
    resume: vi.fn(() => Promise.resolve()),
  });
  const ctx = (s: string) =>
    stub(s) as unknown as Parameters<typeof resumeWhenNeeded>[0];

  it("wakes a suspended or interrupted context while a voice plays", () => {
    const p: Player = { source: "path", label: "Stop", play() {}, pause() {} };
    claim(p, true);
    for (const state of ["suspended", "interrupted"]) {
      const c = ctx(state);
      resumeWhenNeeded(c);
      expect(c.resume).toHaveBeenCalledTimes(1);
    }
    release(p);
  });
  it("wakes it while the beds play with no voice", () => {
    const b = { label: "Stop", play() {}, pause() {} };
    claimBeds(b, true);
    const c = ctx("suspended");
    resumeWhenNeeded(c);
    expect(c.resume).toHaveBeenCalledTimes(1);
    releaseBeds(b);
  });
  it("leaves a running context, and a quiet one, alone", () => {
    const p: Player = { source: "path", label: "Stop", play() {}, pause() {} };
    claim(p, true);
    const running = ctx("running");
    resumeWhenNeeded(running);
    expect(running.resume).not.toHaveBeenCalled();
    release(p);
    const quiet = ctx("suspended");
    resumeWhenNeeded(quiet);
    expect(quiet.resume).not.toHaveBeenCalled();
  });
});

describe("a stop's own beds keep the context awake", () => {
  it("counts a playing bed layer, not while paused all", () => {
    const c = { state: "suspended", resume: vi.fn(() => Promise.resolve()) };
    setLayer("music", "bed.mp3");
    resumeWhenNeeded(c as unknown as Parameters<typeof resumeWhenNeeded>[0]);
    expect(c.resume).toHaveBeenCalledTimes(1);
    pauseAll();
    resumeWhenNeeded(c as unknown as Parameters<typeof resumeWhenNeeded>[0]);
    expect(c.resume).toHaveBeenCalledTimes(1);
  });
});
