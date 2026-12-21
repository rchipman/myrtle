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

/** How long a clip of these words should run, give or take. */
export const expectedMs = (text) =>
  Math.round(
    (text.trim().split(/\s+/).filter(Boolean).length / WORDS_PER_SEC) * 1000,
  );

/**
 * Why a clip is refused, or null. A clip far longer than its words is the
 * narrator saying something it wasn't given (its own instructions, Rob
 * heard it on 2026-12-20), so it is never saved.
 */
export function tooLong(ms, text) {
  const want = expectedMs(text) + 2 * PAD_MS;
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
