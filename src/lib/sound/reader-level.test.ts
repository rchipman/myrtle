import { beforeEach, describe, expect, it, vi } from "vitest";

/** A context that runs, or one the browser holds (no tap yet). */
const ctx = {
  state: "running" as "running" | "suspended",
  resume: vi.fn(async () => {}),
  destination: {},
  createGain: vi.fn(() => {
    const node = { gain: { value: 1 }, connect: vi.fn((to) => to) };
    return node;
  }),
  createMediaElementSource: vi.fn(() => ({ connect: vi.fn((to) => to) })),
};
vi.mock("./controller", () => ({ audioContext: () => ctx }));

const {
  corsReading,
  fromDb,
  levelReading,
  readingAudio,
  readingCrossOrigin,
  readingVolume,
  routed,
  sittingLevels,
} = await import("./reader-level");
const { NARRATORS, readerGainDb } = await import("@/lib/content/narrators");

/** An audio element, as far as reader-level touches one. */
function element(src: string, crossOrigin: string | null, paused = false) {
  const on: Record<string, () => void> = {};
  return {
    src,
    currentSrc: src,
    crossOrigin,
    paused,
    volume: 1,
    pause: vi.fn(),
    addEventListener: (ev: string, f: () => void) => (on[ev] = f),
    fire: (ev: string) => on[ev]?.(),
  } as unknown as HTMLAudioElement & { fire: (ev: string) => void };
}

const settle = () => new Promise((r) => setTimeout(r, 0));
const BOB = "https://openbible.com/audio/souer/BSB_01_Gen_001.mp3";
const ARMENTA =
  "https://archive.org/download/bible_kjv_complete_2001_librivox/bible_001_kjv_128kb.mp3";

describe("each reader's gain (narrator-reader-loudness-match)", () => {
  it("holds each voice's measured gain to the narrator's level", () => {
    const gains = Object.fromEntries(
      NARRATORS.map((n) => [`${n.version} ${n.id}`, n.gainDb]),
    );
    expect(gains).toEqual({
      "BSB souer": 2.5,
      "BSB sophia": 3.9,
      "BSB david": -1.8,
      "BSB arabella": 7.3,
      "BSB frederick-surrey": 5.4,
      "KJV armenta": 5.6,
      "KJV sophia": 5.4,
    });
  });

  it("finds a reading's gain by its reader's name, and none for a stand-in", () => {
    expect(readerGainDb("BSB", "Bob Souer")).toBe(2.5);
    expect(readerGainDb("KJV", "Michael Armenta")).toBe(5.6);
    expect(readerGainDb("KJV", "Sophia")).toBe(5.4);
    expect(readerGainDb("KJV", "Another LibriVox reader")).toBe(0);
  });

  it("raises nothing while the media host's level copies play", () => {
    for (const n of NARRATORS)
      expect(readerGainDb(n.version, n.name, true)).toBe(0);
  });
});

describe("reader-level", () => {
  beforeEach(() => {
    ctx.state = "running";
    vi.clearAllMocks();
  });

  it("asks for CORS only where the host sends it", () => {
    expect(corsReading(ARMENTA)).toBe(true);
    expect(corsReading(BOB)).toBe(false);
    expect(
      corsReading(
        "https://media.example/readings/archive.org/download/x/x.mp3",
      ),
    ).toBe(false);
    expect(corsReading("/audio/paths/x.mp3")).toBe(false);
    expect(readingCrossOrigin(ARMENTA)).toBe("anonymous");
    expect(readingCrossOrigin(BOB)).toBeUndefined();
  });

  it("raises through a gain node, and by volume only goes down", () => {
    expect(readingVolume(5.6, 1, true)).toEqual({
      volume: 1,
      gain: fromDb(5.6),
    });
    expect(readingVolume(5.6, 1, false)).toEqual({ volume: 1, gain: 1 });
    expect(readingVolume(-1.8, 1, false).volume).toBeCloseTo(0.813, 3);
    expect(readingVolume(2.5, 0.5, false).volume).toBeCloseTo(0.667, 3);
  });

  it("plays a sitting's clips softer by the widest gap, never louder", () => {
    const bob = sittingLevels([0, 2.5, undefined]);
    expect(bob.narrator).toBeCloseTo(0.75, 2);
    expect(bob.reading(2.5)).toBe(1);
    expect(sittingLevels([]).narrator).toBe(1);
    const loud = sittingLevels([-1.8]);
    expect(loud.narrator).toBe(1);
    expect(loud.reading(-1.8)).toBeCloseTo(0.813, 3);
  });

  it("routes Michael Armenta through a gain node once he plays", async () => {
    const el = element(ARMENTA, "anonymous", true);
    levelReading(el, 5.6, 0.8);
    expect(routed(el)).toBe(false);
    el.fire("play");
    await settle();
    expect(routed(el)).toBe(true);
    expect(el.volume).toBe(1);
    const node = ctx.createGain.mock.results[0].value;
    expect(node.gain.value).toBeCloseTo(0.8 * fromDb(5.6), 5);
    // a slider moved: the node follows
    levelReading(el, 5.6, 0.5);
    expect(node.gain.value).toBeCloseTo(0.5 * fromDb(5.6), 5);
  });

  it("routes a file set just before its play, before currentSrc is filled", async () => {
    const el = element(ARMENTA, "anonymous");
    (el as { currentSrc: string }).currentSrc = "";
    levelReading(el, 5.6, 1);
    await settle();
    expect(routed(el)).toBe(true);
  });

  it("never routes a file whose host sends no CORS: it plays as it is", async () => {
    const el = element(BOB, null);
    levelReading(el, 2.5, 1);
    await settle();
    expect(routed(el)).toBe(false);
    expect(ctx.createMediaElementSource).not.toHaveBeenCalled();
    expect(el.volume).toBe(1);
  });

  it("gives a routed element's next file from a host with no CORS a fresh element", async () => {
    vi.stubGlobal(
      "Audio",
      class {
        crossOrigin: string | null = null;
      },
    );
    const el = element(ARMENTA, "anonymous");
    levelReading(el, 5.6, 1);
    await settle();
    expect(routed(el)).toBe(true);
    expect(readingAudio(el, ARMENTA)).toBe(el);
    const next = readingAudio(el, BOB);
    expect(next).not.toBe(el);
    expect(el.pause).toHaveBeenCalled();
    expect(next.crossOrigin).toBeNull();
    expect(readingAudio(null, ARMENTA).crossOrigin).toBe("anonymous");
    vi.unstubAllGlobals();
  });

  it("never routes while the context is held: no silent reading", async () => {
    ctx.state = "suspended";
    const el = element(ARMENTA, "anonymous");
    levelReading(el, 5.6, 1);
    await settle();
    expect(routed(el)).toBe(false);
    expect(el.volume).toBe(1);
  });
});
