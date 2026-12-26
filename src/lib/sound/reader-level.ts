/**
 * Every scripture reader as loud as the narrator (narrator-reader-loudness-match;
 * Rob, 2026-12-24: "can we boost bob on reading where sulafat is the main
 * speaker to match her volume?" then "what about michael?"). Each voice's
 * gain is in narrators.ts. The media host's copies of the readings are made
 * at the narrator's level already, so with the mirror on (readings-mirror-r2)
 * every gain is 0 and nothing here is raised, routed or turned down; the
 * rest is for readings that stream from their own sites.
 *
 * An element's volume only goes down, so a reader quieter than the narrator
 * is raised through a Web Audio gain node. That reads the file's samples,
 * which a browser allows only when the file's host sends CORS: archive.org
 * (Michael Armenta's KJV) does, openbible.com (Bob Souer's BSB) doesn't. A file from a host that doesn't
 * would play silence through the node, so it is never routed there: it
 * plays at full, and where the narrator's clips play beside it (a Path stop,
 * a deep dive, Go further) they play that much softer instead.
 *
 * An element is routed only once the app's audio context is running (after
 * a tap), so a context the browser holds can't silence a reading either.
 */
import { audioContext } from "./controller";

/** dB to an amplitude: -2 dB is 0.79. */
export const fromDb = (db: number) => 10 ** (db / 20);

/** Reading hosts that send Access-Control-Allow-Origin (checked 2026-12-24;
 * archive.org's redirect to its file server sends it too). */
const CORS_HOSTS = ["archive.org", "www.archive.org"];

/** Can a reading's file be read through Web Audio: its host sends CORS. The
 * media host's copies need no raising, so they are never asked for that way. */
export function corsReading(src: string): boolean {
  try {
    return CORS_HOSTS.includes(new URL(src).hostname);
  } catch {
    return false;
  }
}

/**
 * What an element plays a reading at: the reader's gain over the listener's
 * voice level. Raised through its gain node when it has one, else by volume,
 * which can't pass full.
 */
export function readingVolume(
  db: number,
  level: number,
  routed: boolean,
): { volume: number; gain: number } {
  const k = level * fromDb(db);
  return routed ? { volume: 1, gain: k } : { volume: Math.min(1, k), gain: 1 };
}

/**
 * A sitting that plays the narrator's clips and readings on one element,
 * which is never routed (its readings may come from a host with no CORS):
 * everything plays under full by the widest gap, so each reading reaches
 * the narrator's level. Bob Souer at +2 dB: the clips at 0.79, he at full.
 */
export function sittingLevels(gains: Array<number | undefined>) {
  const shift = Math.max(0, ...gains.map((g) => g ?? 0));
  return {
    narrator: fromDb(-shift),
    reading: (db = 0) => fromDb(db - shift),
  };
}

type Want = { db: number; level: number };
const nodes = new WeakMap<HTMLMediaElement, GainNode>();
const wants = new WeakMap<HTMLMediaElement, Want>();
const waiting = new WeakSet<HTMLMediaElement>();

/** Is this element read through a gain node (and so held to CORS files). */
export const routed = (el: HTMLMediaElement) => nodes.has(el);

/**
 * The element to load a reading's file into, ready before its src is set:
 * it asks the host for CORS where the host sends it. One already routed
 * can't play a file from a host that doesn't (it would be silent), so a
 * fresh element stands in for it.
 */
export function readingAudio(
  el: HTMLAudioElement | null,
  src: string,
): HTMLAudioElement {
  const cors = corsReading(src);
  if (el && routed(el) && !cors) {
    el.pause();
    el = null;
  }
  const a = el ?? new Audio();
  if (!routed(a)) a.crossOrigin = cors ? "anonymous" : null;
  return a;
}

/** The crossOrigin a reading's <audio> asks with. */
export const readingCrossOrigin = (src: string) =>
  corsReading(src) ? ("anonymous" as const) : undefined;

function apply(el: HTMLMediaElement) {
  const w = wants.get(el);
  if (!w) return;
  const node = nodes.get(el);
  const { volume, gain } = readingVolume(w.db, w.level, !!node);
  el.volume = volume;
  if (node) node.gain.value = gain;
}

/** Route the element through a gain node, once the context runs. */
function route(el: HTMLMediaElement) {
  if (routed(el) || waiting.has(el)) return;
  waiting.add(el);
  const go = () => {
    const ctx = audioContext();
    if (!ctx) return;
    void ctx
      .resume()
      .then(() => {
        const w = wants.get(el);
        if (routed(el) || ctx.state !== "running" || !w || w.db <= 0) return;
        // asked without CORS, or a file from a host that sends none: as is
        // (currentSrc is empty until the file is picked: src says the same)
        const src = el.currentSrc || el.src;
        if (el.crossOrigin !== "anonymous" || !corsReading(src)) return;
        const node = ctx.createGain();
        ctx.createMediaElementSource(el).connect(node).connect(ctx.destination);
        nodes.set(el, node);
        apply(el);
      })
      .catch(() => {})
      .finally(() => waiting.delete(el));
  };
  if (!el.paused) go();
  else el.addEventListener("play", go, { once: true });
}

/**
 * Play a reading at the narrator's level: `db` is its reader's gain
 * (narrators.ts), `level` the listener's voice level. Call it again when
 * either changes.
 */
export function levelReading(el: HTMLMediaElement, db = 0, level = 1) {
  wants.set(el, { db, level });
  apply(el);
  if (db > 0 && el.crossOrigin === "anonymous") route(el);
}
