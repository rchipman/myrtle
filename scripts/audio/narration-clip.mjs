import { execFileSync } from "node:child_process";

// What every narration clip must be, apart from its words
// (narration-reads-prompt): how its edges are shaped, and how long it may be.

/** Words a second the narrator speaks; a clip is judged against this. */
export const WORDS_PER_SEC = 2.6;
/**
 * How much longer than its words a clip may run before it is refused: 5 s,
 * plus a tenth of its length, since a minute-long idea read a little slower
 * runs 6 to 9 s over (5 refused on the first Whole Story fetch). The old
 * style note ran 11 to 13 s; the aligner checks every clip besides.
 */
export const SLACK_MS = 5000;
export const SLACK_SHARE = 0.1;
/** True silence at each end, so one clip never clicks into the next. */
export const PAD_MS = 120;

/** A respelling of capitalised words joined by hyphens, said as its words
 * (Berean-Standard-Bible, content/pronounce.json); never es-Safi, well-known
 * or YAH-weh, each said as one. */
const JOINED_WORDS = /^\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)+\p{P}*$/u;

/** How many words a number is said in: 288 is two hundred eighty-eight, four
 * (questions-read-aloud-rollout: a question's choices can be all numbers). */
function numberWords(n) {
  if (n >= 1e6) return numberWords(Math.floor(n / 1e6)) + 1 + rest(n % 1e6);
  if (n >= 1e3) return numberWords(Math.floor(n / 1e3)) + 1 + rest(n % 1e3);
  if (n >= 100) return 2 + rest(n % 100);
  return n > 20 && n % 10 ? 2 : 1;
}
const rest = (n) => (n ? numberWords(n) : 0);
const NUMBER = /^\p{P}*(\d[\d,]*)\p{P}*$/u;

/** How many words a written word is said in. */
function saidWords(w) {
  const n = NUMBER.exec(w);
  if (n) return numberWords(Number(n[1].replaceAll(",", "")));
  return JOINED_WORDS.test(w) ? w.split("-").length : 1;
}

/** How long a clip of these words should run, give or take. */
export const expectedMs = (text) =>
  Math.round(
    (text
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .reduce((n, w) => n + saidWords(w), 0) /
      WORDS_PER_SEC) *
      1000,
  );

/**
 * The pauses a question is read with: one after each sentence, its choices
 * each being one (0.7 s, measured over 2,999 questions:
 * questions-read-aloud-rollout).
 */
export const choicePausesMs = (text) =>
  700 * Math.max(0, text.split(/[.?!]["'’”)]*\s+/).length - 1);

/**
 * The pauses a why's list is read with, one after each comma (0.36 s,
 * measured on the nine fruit of the Spirit, a good take refused as too long:
 * questions-read-aloud-land). A comma inside a number is none.
 */
export const listPausesMs = (text) => 360 * (text.match(/,\s/g) ?? []).length;

/**
 * Why a clip is refused, or null. A clip far longer than its words is the
 * narrator saying something it wasn't given (its own instructions, Rob
 * heard it on 2026-12-20), so it is never saved. `pausesMs` is what its
 * pauses add, for a question and its choices.
 */
export function tooLong(ms, text, pausesMs = 0) {
  const want = expectedMs(text) + 2 * PAD_MS + pausesMs;
  return ms > want + SLACK_MS + SLACK_SHARE * want
    ? `${(ms / 1000).toFixed(1)} s for ${(want / 1000).toFixed(1)} s of words`
    : null;
}

/**
 * The ffmpeg filter for a clip: silence off both ends, loudness evened,
 * a 30 ms fade in and an 80 ms fade out, then PAD_MS of true silence at
 * each end (no hard cut, no fizzle between clips).
 */
export const CLIP_FILTER = [
  "silenceremove=start_periods=1:start_threshold=-50dB",
  "areverse",
  "silenceremove=start_periods=1:start_threshold=-50dB",
  "areverse",
  "loudnorm=I=-16:TP=-1.5",
  "aresample=24000",
  "afade=t=in:d=0.03",
  "areverse",
  "afade=t=in:d=0.08",
  "areverse",
  `adelay=${PAD_MS}:all=1`,
  `apad=pad_dur=${PAD_MS / 1000}`,
].join(",");

/*
 * The voice model's tail (narration-clip-tail-static): every clip it makes
 * ends in about 200 ms of broadband noise, a burst of static, sometimes after
 * a short gap past the last word and sometimes right on it. The silence trim
 * above stops at the burst, so CLIP_FILTER alone keeps it. shapeTail finds it
 * and cuts it off, so a clip ends on its last word, faded and padded as
 * CLIP_FILTER ends one. Both new clips (narrate.mjs) and published ones
 * (clip-tails.mjs) go through it.
 */

/** Samples a second the clips are made and judged at. */
export const CLIP_RATE = 24000;
/** A window of 20 ms, the unit every measure below is taken in. */
const WIN = CLIP_RATE / 50;
const FFT = 512;
/** Below this a sample is silence (-50 dB of full scale, as CLIP_FILTER). */
const QUIET = 32768 * 10 ** (-50 / 20);

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len)
      for (let k = 0; k < len / 2; k++) {
        const c = Math.cos(a * k);
        const s = Math.sin(a * k);
        const p = i + k + len / 2;
        const xr = re[p] * c - im[p] * s;
        const xi = re[p] * s + im[p] * c;
        re[p] = re[i + k] - xr;
        im[p] = im[i + k] - xi;
        re[i + k] += xr;
        im[i + k] += xi;
      }
  }
}

/**
 * Each 20 ms window's loudness (RMS, in 16-bit steps) and spectral flatness
 * (0 a pure tone, near 0.56 white noise; plain, unwindowed, so a burst of
 * static reads 0.25 to 0.55 and a voiced word under 0.1).
 */
export function windows(samples, first = 0) {
  const out = [];
  for (let from = first * WIN; from + WIN <= samples.length; from += WIN) {
    const re = new Float64Array(FFT);
    const im = new Float64Array(FFT);
    let sq = 0;
    for (let i = 0; i < WIN; i++) {
      const v = samples[from + i];
      sq += v * v;
      re[i] = v;
    }
    fft(re, im);
    let logs = 0;
    let sum = 0;
    for (let k = 1; k < FFT / 2; k++) {
      const p = re[k] * re[k] + im[k] * im[k] + 1e-9;
      logs += Math.log(p);
      sum += p;
    }
    const n = FFT / 2 - 1;
    out.push({
      rms: Math.sqrt(sq / WIN),
      flat: Math.exp(logs / n) / (sum / n),
    });
  }
  return out;
}

/** The first of the last 64 windows: the tail, all the measures below need. */
const tailFrom = (samples) =>
  Math.max(0, Math.floor(samples.length / WIN) - 64);

/** Where the pad of true silence at the end begins, in windows. */
function padStart(w) {
  let i = w.length;
  while (i > 0 && w[i - 1].rms < QUIET / 4) i--;
  return i;
}

/**
 * The burst at the end, as [first window, pad's first window), or null
 * where there is none. It is the last stretch before the pad: about ten
 * windows, opening with a sharp jump in loudness, noisy on the whole (mean
 * flatness over 0.2, where the last word is under 0.1).
 */
export function tailBurst(w) {
  const end = padStart(w);
  // the onset: the first sharp jump 7 to 13 windows before the pad from
  // which on it is noisy (the burst dips once in its middle, so the jump
  // after the dip is not its start)
  for (let k = Math.max(1, end - 13); k <= end - 7; k++) {
    const rise = w[k].rms / Math.max(w[k - 1].rms, QUIET);
    if (w[k].rms <= 800 || rise < 2.5) continue;
    const run = w.slice(k, end);
    const flat = run.reduce((a, x) => a + x.flat, 0) / run.length;
    if (flat > 0.2) return [k, end];
  }
  return null;
}

/**
 * A clip's samples with its tail burst cut off: then the quiet before it,
 * an 80 ms fade on the last word and PAD_MS of silence, as CLIP_FILTER ends
 * a clip. A clip with no burst comes back as it was.
 */
export function shapeTail(samples) {
  const first = tailFrom(samples);
  const w = windows(samples, first);
  const burst = tailBurst(w);
  if (!burst) return samples;
  // the gap before it: its quiet windows, then down to the last sample
  // over the silence line
  let k = burst[0];
  while (k > 0 && w[k - 1].rms < QUIET) k--;
  let end = (first + k) * WIN;
  while (end > 0 && Math.abs(samples[end - 1]) < QUIET) end--;
  const fade = Math.min(end, Math.round(CLIP_RATE * 0.08));
  const pad = Math.round((CLIP_RATE * PAD_MS) / 1000);
  const out = new Int16Array(end + pad);
  out.set(samples.subarray(0, end));
  for (let i = 0; i < fade; i++)
    out[end - fade + i] = Math.round(
      out[end - fade + i] * (1 - (i + 1) / fade),
    );
  return out;
}

/**
 * Whether a clip still ends in static, as check:clip-tails judges it: in
 * the 400 ms before its pad, 3 or more windows louder than RMS 1500 and
 * flatter than 0.3 (every clip before the fix: 3391 of 3391).
 */
export function staticTail(samples) {
  const w = windows(samples, tailFrom(samples));
  const end = padStart(w);
  return (
    w
      .slice(Math.max(0, end - 20), end)
      .filter((x) => x.rms > 1500 && x.flat > 0.3).length >= 3
  );
}

/**
 * A clip's word timings fitted to its length after its tail is cut: no word
 * runs into the pad, and every word keeps a time of its own. Where the
 * aligner had placed the last word in the static (it heard the burst as the
 * word), the word is given the moment before the clip's end, after the word
 * before it, so the caption still lights it while the voice says it.
 */
export function fitWords(timed, lengthMs) {
  const last = lengthMs - PAD_MS;
  // the words the aligner placed at or past the clip's end, all at its tail
  const late = timed.findIndex((t) => t[2] >= last);
  for (const t of late < 0 ? timed : timed.slice(0, late))
    t[3] = Math.min(t[3], last);
  if (late < 0) return timed;
  // they share the stretch before the end, in order, after the word before
  // them has begun, each with a start of its own
  const n = timed.length - late;
  const prev = timed[late - 1];
  const from = Math.max(
    prev ? prev[2] + 1 : 0,
    Math.min(prev ? prev[3] : 0, last - 250 * n),
  );
  const step = Math.max(1, (last - from) / n);
  timed.slice(late).forEach((t, k) => {
    t[2] = Math.round(from + k * step);
    t[3] = Math.round(from + (k + 1) * step);
  });
  return timed;
}

/**
 * The one step every Gemini voicing download goes through before it is kept
 * (narration-clip-tail-static, Rob 2026-12-21: "a clean up script to the
 * gemini voicing downloads to remove that static as a matter of course"):
 * the model's raw audio (16-bit mono PCM at `rate`) shaped by CLIP_FILTER,
 * its tail burst cut (shapeTail), and encoded as every clip is (24 kHz mono,
 * 48 kbps) to `file`. narration-clip.test.ts fails on a script that writes
 * voiced audio without it.
 */
export function voicedClip(pcm, rate, file) {
  const shaped = execFileSync(
    "ffmpeg",
    ["-loglevel", "error", "-f", "s16le", "-ar", String(rate), "-ac", "1"]
      .concat(["-i", "-", "-af", CLIP_FILTER, "-ar", String(CLIP_RATE)])
      .concat(["-ac", "1", "-f", "s16le", "-"]),
    { input: pcm, maxBuffer: 1 << 28 },
  );
  const tail = shapeTail(
    new Int16Array(shaped.buffer, shaped.byteOffset, shaped.length >> 1),
  );
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "s16le",
      "-ar",
      String(CLIP_RATE),
    ].concat(["-ac", "1", "-i", "-", "-b:a", "48k", file]),
    { input: Buffer.from(tail.buffer, tail.byteOffset, tail.byteLength) },
  );
}
