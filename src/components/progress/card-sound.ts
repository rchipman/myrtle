"use client";
/**
 * The sounds of a deck being handled in a celebration (Rob, 2026-12-12: card
 * sounds to match the books' page turns). Made in the browser like the page
 * turn: soft filtered noise, a little different each time, at the reader's
 * "Sound of the scene" level, so silent when that is off.
 */
import {
  burst,
  context,
  sceneLevel,
  vary,
} from "@/components/passport/page-sound";

/** Under the page turn: cards are lighter than leaves. */
const LEVEL = 0.035;

function ready() {
  const level = sceneLevel();
  if (!level) return null;
  const a = context();
  return a ? { a, peak: LEVEL * level } : null;
}

/** One card's edge snapping past the next: short and bright. */
function snap(a: AudioContext, at: number, peak: number) {
  burst(a, at, "bandpass", [[0, vary(3800, 0.15)]], 1.2, [
    [0.004, vary(peak, 0.25)],
    [0.03, 0],
  ]);
}

/** A riffle: many cards running off the thumb, slowing at the end. */
export function cardRiffle(cards = 12) {
  const r = ready();
  if (!r) return;
  const start = r.a.currentTime + 0.01;
  const n = Math.min(Math.max(cards, 6), 18);
  let t = 0;
  for (let i = 0; i < n; i++) {
    snap(r.a, start + t, r.peak * (0.6 + 0.4 * Math.sin((Math.PI * i) / n)));
    t += vary(0.022 + (i / n) * 0.02, 0.25);
  }
}

/** One card flicked into place, quiet enough to run through a deck. */
export function cardFlick() {
  const r = ready();
  if (!r) return;
  const at = r.a.currentTime + 0.01;
  burst(
    r.a,
    at,
    "bandpass",
    [
      [0, vary(2600, 0.15)],
      [0.06, vary(1500, 0.1)],
    ],
    0.8,
    [
      [0.01, vary(r.peak * 0.7, 0.2)],
      [0.07, 0],
    ],
  );
}

/** The cards squared up into a deck: a soft, low tap. */
export function cardTap() {
  const r = ready();
  if (!r) return;
  const at = r.a.currentTime + 0.01;
  burst(r.a, at, "lowpass", [[0, vary(650, 0.1)]], 0.6, [
    [0.006, r.peak * 1.6],
    [0.09, 0],
  ]);
  snap(r.a, at + 0.012, r.peak * 0.5);
}
