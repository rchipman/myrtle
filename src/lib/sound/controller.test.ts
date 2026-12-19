import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BED_KEY,
  MIX_KEY,
  MUTE_KEY,
  claim,
  getSound,
  level,
  playing,
  queueAt,
  release,
  resetSound,
  setLayer,
  setLevel,
  setMuted,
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
