import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  expectedMs,
  fitWords,
  PAD_MS,
  shapeTail,
  staticTail,
  tailBurst,
  choicePausesMs,
  listPausesMs,
  tooLong,
  voicedClip,
  windows,
} from "./narration-clip.mjs";

const line =
  "David has won a battle, but not yet a throne. Next, a king after God's heart, and a prophet who will not stay silent.";

describe("narration clip guard", () => {
  it("expects about 2.6 words a second", () => {
    expect(expectedMs(line)).toBe(Math.round((24 / 2.6) * 1000));
  });
  it("counts each word of a hyphen-joined respelling (go-further-initialisms-said)", () => {
    expect(expectedMs("The Berean-Standard-Bible has it")).toBe(
      Math.round((6 / 2.6) * 1000),
    );
    // and only that: a hyphenated word or a syllable respelling is one
    expect(
      expectedMs("Tell es-Safi, a well-known YAH-weh, King-James-Version."),
    ).toBe(Math.round((8 / 2.6) * 1000));
  });
  it("keeps a clip that runs as long as its words", () => {
    expect(tooLong(9800, line)).toBeNull();
  });
  it("refuses a clip that speaks its instructions too", () => {
    // what Rob heard: 22.9 s for 24 words, 13 s of style note first
    expect(tooLong(22912, line)).toMatch(/22\.9 s for 9\.5 s/);
  });
  it("counts a number by the words it is said in (questions-read-aloud-rollout)", () => {
    const words = (t: string) => Math.round((expectedMs(t) / 1000) * 2.6);
    expect(words("38,000. 288. 1,100,000. 70. 21, (12)")).toBe(
      3 + 4 + 5 + 1 + 2 + 1,
    );
    // read right, 12.1 s, and refused as 5.2 s of words
    const ask =
      "How many Levites thirty and older were counted? 38,000. 24,000. 4,000. 288.";
    expect(tooLong(12100, ask)).toBeNull();
    expect(tooLong(12100 + 5000, ask)).not.toBeNull();
  });
  it("allows a question the pause after each choice (questions-read-aloud-rollout)", () => {
    const ask = "Who fled the city? Zedekiah. Jeremiah. Baruch. Gedaliah.";
    expect(choicePausesMs(ask)).toBe(4 * 700);
    expect(tooLong(10700, ask)).not.toBeNull();
    expect(tooLong(10700, ask, choicePausesMs(ask))).toBeNull();
    // still not with the style note read out first
    expect(tooLong(10700 + 13000, ask, choicePausesMs(ask))).not.toBeNull();
  });
  it("counts the pause after each thing in a why's list", () => {
    // fruit-of-the-spirit-quiz/q4-why, 11.8 s: refused, though a good take
    const why =
      "The nine are love, joy, peace, patience, kindness, goodness, faithfulness, gentleness and self-control.";
    expect(listPausesMs(why)).toBe(7 * 360);
    expect(listPausesMs("It took 10,000 men.")).toBe(0);
    expect(tooLong(11800, why)).not.toBeNull();
    expect(tooLong(11800, why, listPausesMs(why))).toBeNull();
    // still not with the style note read out first
    expect(tooLong(11800 + 11000, why, listPausesMs(why))).not.toBeNull();
  });
  it("allows 5 s of slack and a tenth of the clip", () => {
    const want = expectedMs(line) + 240;
    const slack = 5000 + want / 10;
    expect(tooLong(want + slack, line)).toBeNull();
    expect(tooLong(want + slack + 1, line)).not.toBeNull();
  });
  it("keeps a long idea read a little slowly", () => {
    // _idea/dry-bones on the first fetch: 71.2 s for 62.2 s of words
    const words = Array(Math.round(62 * 2.6))
      .fill("word")
      .join(" ");
    expect(tooLong(71200, words)).toBeNull();
    // but not with the old style note read out first
    expect(tooLong(62000 + 13000, words)).not.toBeNull();
  });
});

describe("the voice model's tail burst (narration-clip-tail-static)", () => {
  const RATE = 24000;
  const ms = (n: number) => Math.round((n * RATE) / 1000);
  // a seeded noise, so the test is the same every run
  let seed = 7;
  const noise = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  };
  /** A word (a voiced tone), a gap, a burst of static with its dip, a pad. */
  function clip({ burst = true, gap = 200 } = {}) {
    const parts: number[] = [];
    for (let i = 0; i < ms(800); i++)
      parts.push(6000 * Math.sin((2 * Math.PI * 180 * i) / RATE));
    for (let i = 0; i < ms(gap); i++) parts.push(noise() * 40);
    if (burst)
      for (let i = 0; i < ms(200); i++) {
        // loud, a dip about 70 ms in, then a second hump fading out
        const t = i / ms(200);
        const level = t > 0.3 && t < 0.4 ? 1500 : 20000 * (1 - t * 0.6);
        parts.push(noise() * level);
      }
    for (let i = 0; i < ms(120); i++) parts.push(0);
    return Int16Array.from(parts);
  }

  it("cuts the burst and the gap, and ends on the word, faded and padded", () => {
    const before = clip();
    expect(staticTail(before)).toBe(true);
    const after = shapeTail(before);
    expect(staticTail(after)).toBe(false);
    // the word (800 ms) and the pad (120 ms) are kept, the rest is gone
    expect(after.length).toBeGreaterThan(ms(780 + 120));
    expect(after.length).toBeLessThan(ms(820 + 120));
    // the pad is silence, and the word fades into it
    expect(Math.max(...after.subarray(after.length - ms(120)))).toBe(0);
    expect(Math.abs(after[after.length - ms(121)])).toBeLessThan(200);
  });

  it("starts the cut at the burst's first onset, not after its dip", () => {
    // right on the word, as about a third are: one quiet window between
    const after = shapeTail(clip({ gap: 20 }));
    expect(after.length).toBeLessThan(ms(820 + 120));
  });

  it("leaves a clip with no burst as it was", () => {
    const plain = clip({ burst: false });
    expect(shapeTail(plain)).toBe(plain);
    expect(staticTail(plain)).toBe(false);
  });

  it("finds a burst only in the noisy stretch before the pad", () => {
    expect(tailBurst(windows(clip({ burst: false })))).toBeNull();
    expect(tailBurst(windows(clip()))).not.toBeNull();
  });
});

describe("word timings stay inside their clips", () => {
  it("no word ends past its clip's last sound, on any path", () => {
    const dir = "data/audio/narration";
    const late: string[] = [];
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".words.json"))) {
      const id = f.replace(".words.json", "");
      const manifest = JSON.parse(readFileSync(`${dir}/${id}.json`, "utf8"));
      const words = JSON.parse(readFileSync(`${dir}/${f}`, "utf8"));
      for (const [key, timed] of Object.entries<number[][]>(words)) {
        const length = manifest[key]?.ms;
        if (!length) continue;
        const last = timed.at(-1);
        if (last && last[3] > length - PAD_MS) late.push(`${id} ${key}`);
      }
    }
    expect(late).toEqual([]);
  });
});

describe("fitting word timings to a cut clip", () => {
  it("keeps every word inside the clip, each with a time of its own", () => {
    // the aligner heard the burst as the last word: it starts past the end
    const timed = [
      [0, 3, 100, 400],
      [4, 6, 450, 600],
      [7, 9, 1300, 1500],
    ];
    fitWords(timed, 1000);
    expect(timed[2]).toEqual([7, 9, 600, 880]);
    expect(timed.every((t) => t[2] < t[3])).toBe(true);
    // the words before it are as they were
    expect(timed[0]).toEqual([0, 3, 100, 400]);
  });

  it("gives every published word a time of its own", () => {
    const dir = "data/audio/narration";
    const empty: string[] = [];
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".words.json")))
      for (const [key, timed] of Object.entries<number[][]>(
        JSON.parse(readFileSync(`${dir}/${f}`, "utf8")),
      ))
        if (timed.some((t) => t[2] >= t[3])) empty.push(`${f} ${key}`);
    expect(empty).toEqual([]);
  });
});

describe("several words past a cut clip's end", () => {
  it("share the stretch before it in order, each starting after the last", () => {
    const timed = [
      [0, 3, 100, 980],
      [4, 6, 1200, 1300],
      [7, 9, 1300, 1500],
    ];
    fitWords(timed, 1000);
    const starts = timed.map((t) => t[2]);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    expect(new Set(starts).size).toBe(3);
    expect(timed.every((t) => t[2] < t[3] && t[3] <= 880)).toBe(true);
  });
});

describe("every voicing download goes through voicedClip", () => {
  // a script that asks Gemini for speech (a speechConfig, or a TTS model)
  const voices = /speechConfig|-tts\b/;
  // the ledger and the price list name the model but voice nothing
  const notVoicing = new Set([
    "scripts/audio/voicing-ledger.mjs",
    "scripts/gemini/prices.mjs",
  ]);
  const scripts = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? e.name === "node_modules"
          ? []
          : scripts(`${dir}/${e.name}`)
        : /\.(m?js|ts|py)$/.test(e.name) && !/\.test\.ts$/.test(e.name)
          ? [`${dir}/${e.name}`]
          : [],
    );

  it("so no clip is kept with the model's static still on it", () => {
    const voicing = scripts("scripts").filter(
      (f) => !notVoicing.has(f) && voices.test(readFileSync(f, "utf8")),
    );
    // narrate.mjs voices the paths; a new voicing script joins this list
    expect(voicing).toContain("scripts/audio/narrate.mjs");
    const skips = voicing.filter(
      (f) => !/\bvoicedClip\(/.test(readFileSync(f, "utf8")),
    );
    expect(skips).toEqual([]);
  });

  it("and adds its run to the voicing ledger (voicing-usage-ledger)", () => {
    const voicing = scripts("scripts").filter(
      (f) => !notVoicing.has(f) && voices.test(readFileSync(f, "utf8")),
    );
    const unledgered = voicing.filter(
      (f) => !/\bappendRun\(/.test(readFileSync(f, "utf8")),
    );
    expect(unledgered).toEqual([]);
  });

  it.skipIf(!hasFfmpeg())("shapes, cuts the static and encodes", () => {
    const RATE = 24000;
    const samples: number[] = [];
    for (let i = 0; i < RATE * 0.8; i++)
      samples.push(6000 * Math.sin((2 * Math.PI * 180 * i) / RATE));
    for (let i = 0; i < RATE * 0.02; i++) samples.push(0);
    // broadband static, seeded, with the burst's dip a third of the way in
    let seed = 11;
    for (let i = 0; i < RATE * 0.2; i++) {
      seed = (seed * 16807) % 2147483647;
      const t = i / (RATE * 0.2);
      const level = t > 0.3 && t < 0.4 ? 1500 : 20000 * (1 - t * 0.6);
      samples.push((seed / 2147483647 - 0.5) * level);
    }
    const pcm = Buffer.from(Int16Array.from(samples).buffer);
    const dir = mkdtempSync(join(tmpdir(), "voiced-"));
    try {
      const file = join(dir, "clip.mp3");
      voicedClip(pcm, RATE, file);
      const out = execFileSync(
        "ffmpeg",
        [
          "-v",
          "error",
          "-i",
          file,
          "-f",
          "s16le",
          "-ac",
          "1",
          "-ar",
          "24000",
          "-",
        ],
        { maxBuffer: 1 << 26 },
      );
      const clip = new Int16Array(out.buffer, out.byteOffset, out.length >> 1);
      expect(staticTail(clip)).toBe(false);
      // the burst is gone: the 800 ms word and the two pads, not the 1.26 s
      // CLIP_FILTER alone would keep
      expect(clip.length / RATE).toBeLessThan(1.12);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

function hasFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}
