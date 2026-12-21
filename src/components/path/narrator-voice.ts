/**
 * The Path narrator's one audio element for the whole visit: an iPhone lets
 * a page play only an element first played inside a tap, so every stop
 * reuses it (StopNarrator), and the board's Play opens it inside its own tap
 * before the stop's page loads (path-narration-play-from-stepper).
 */
let el: HTMLAudioElement | null = null;

/** A fifth of a second of silence, to open the element inside a tap. */
const SILENCE =
  "data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA";

export function voice() {
  el ??= new Audio();
  el.preload = "auto";
  return el;
}

/** The element, only if a stop has made it. */
export const voiceIfMade = () => el;

/** From a tap that will start the narrator once its stop's page is up. */
export function openVoice() {
  const v = voice();
  // already opened, or holding a clip: leave it be
  if (v.src) return;
  v.src = SILENCE;
  void v.play().catch(() => {});
}
