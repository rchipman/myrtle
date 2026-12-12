"use client";
/**
 * The sound of a passport leaf turning (Rob, 2026-12-12: "page turn sound
 * effects ... something subtle"). Made in the browser, no file: a soft
 * swish of filtered noise as the leaf lifts and crosses, then a faint flap
 * as it lands, a little different each time. It sits at the reader's "Sound
 * of the scene" level (sound-mix.tsx), so it is silent when that is off.
 */
import { readMix } from "@/components/bible/sound-mix";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** How loud a turn is at a scene level of 1: under everything else. */
const LEVEL = 0.05;

export function context() {
  if (typeof AudioContext === "undefined") return null;
  ctx ??= new AudioContext();
  void ctx.resume();
  if (!noise) {
    const len = Math.floor(ctx.sampleRate * 0.8);
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  return ctx;
}

export const vary = (x: number, by: number) =>
  x * (1 + (Math.random() * 2 - 1) * by);

/** One burst of noise through a filter, shaped by a gain envelope. */
export function burst(
  a: AudioContext,
  at: number,
  type: BiquadFilterType,
  freqs: [number, number][],
  q: number,
  env: [number, number][],
) {
  const src = a.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = vary(1, 0.15);
  const f = a.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freqs[0][1], at);
  for (const [t, hz] of freqs.slice(1))
    f.frequency.linearRampToValueAtTime(hz, at + t);
  const g = a.createGain();
  g.gain.setValueAtTime(0, at);
  for (const [t, v] of env) g.gain.linearRampToValueAtTime(v, at + t);
  src.connect(f).connect(g).connect(a.destination);
  const end = env[env.length - 1][0];
  src.start(at, Math.random() * 0.3);
  src.stop(at + end + 0.05);
}

/** The reader's scene level; 0 when sound is off. */
export function sceneLevel() {
  try {
    return readMix().sound;
  } catch {
    return 1;
  }
}

/** One leaf: lift and cross, then land. */
function leaf(a: AudioContext, at: number, level: number) {
  const peak = vary(LEVEL * level, 0.2);
  const lift = vary(0.2, 0.15);
  burst(
    a,
    at,
    "bandpass",
    [
      [0, vary(1400, 0.1)],
      [lift, vary(3600, 0.1)],
      [0.5, vary(1600, 0.1)],
    ],
    0.7,
    [
      [0.04, peak * 0.3],
      [lift, peak],
      [0.38, peak * 0.4],
      [0.5, 0],
    ],
  );
  // the landing: lower and short
  burst(a, at + vary(0.5, 0.06), "lowpass", [[0, vary(900, 0.15)]], 0.5, [
    [0.008, peak * 0.9],
    [0.07, 0],
  ]);
}

/** Turn `leaves` leaves; several riffle, a few at most. */
export function pageTurn(leaves = 1) {
  if (leaves < 1) return;
  let level = 1;
  try {
    level = readMix().sound;
  } catch {}
  if (!level) return;
  const a = context();
  if (!a) return;
  const now = a.currentTime + 0.01;
  for (let i = 0; i < Math.min(leaves, 3); i++)
    leaf(a, now + i * vary(0.11, 0.2), i ? level * 0.7 : level);
}

/**
 * The hand stamp pressing down (Rob, 2026-12-12: "add a sound for the
 * stamper as well"): a soft, low thump of the rubber on paper with a little
 * wooden knock of the handle in it, then a faint peel as it lifts.
 */
export function stampPress() {
  const level = sceneLevel();
  if (!level) return;
  const a = context();
  if (!a) return;
  const at = a.currentTime + 0.01;
  const peak = vary(LEVEL * level * 2.4, 0.15);
  burst(
    a,
    at,
    "lowpass",
    [
      [0, vary(260, 0.1)],
      [0.12, 120],
    ],
    0.7,
    [
      [0.005, peak],
      [0.14, 0],
    ],
  );
  burst(a, at, "bandpass", [[0, vary(950, 0.1)]], 2.5, [
    [0.003, peak * 0.45],
    [0.05, 0],
  ]);
  // the lift: rubber leaving the page
  burst(
    a,
    at + vary(0.2, 0.1),
    "bandpass",
    [
      [0, 2200],
      [0.08, 3200],
    ],
    0.9,
    [
      [0.03, peak * 0.12],
      [0.09, 0],
    ],
  );
}
