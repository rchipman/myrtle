"use client";
/**
 * A Path stop read aloud (whole-story-touchstone, mock C): Read's play ring
 * in the step's foot bar, SoundMix beside it, the music note bottom left.
 * Play reads the step's parts (the stop's script, lib/content/stop-narration)
 * and turns to the next step as each ends, turning an idea's cards as its
 * clip goes; at the end of the stop it carries on to the next one, along the
 * board, and that stop starts by itself, its welcome left out. The beds are
 * the stop page's (useBoardSound, path-sound-under-deck): the stop's music
 * and scene, under the deck whether or not it is read aloud, lower while the
 * narrator speaks, handed on to the next stop. It all runs on the app's
 * one sound controller: the levels, now playing and the queue of stops.
 *
 * One audio element for the whole visit: an iPhone lets a page play only
 * an element first played inside a tap, so every stop reuses it.
 */
import { useEffect, useRef, useState } from "react";
import { PlayRing } from "@/components/myrtle/play-ring";
import { SoundMix } from "@/components/bible/sound-mix";
import { MusicNote } from "@/components/bible/music-note";
import type { BoardSound } from "./board-sound";
import * as soundCtl from "@/lib/sound/controller";
import { useProgress } from "@/lib/progress/hooks";
import { readerMode } from "@/lib/progress/rules";
import type { FlowSnapshot } from "@/lib/flow";
import type { NarrationPart, StopScript } from "@/lib/content/stop-narration";
import { mediaUrl } from "@/lib/media";
import { ListeningResting } from "@/components/myrtle/listening-resting";

/** The next stop to start by itself, kept for the move along the board. */
const PLAY_ON = "myrtle:path-play-on";
/** A breath between one step and the next. */
const GAP_MS = 700;

let voiceEl: HTMLAudioElement | null = null;
function voice() {
  voiceEl ??= new Audio();
  voiceEl.preload = "auto";
  return voiceEl;
}

const length = (p: NarrationPart) =>
  p.kind === "verses" ? p.end - p.start : p.ms;

const clock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export type RoadStop = { id: string; label: string; href: string };

export function StopNarrator({
  script,
  stepIds,
  index,
  go,
  flow,
  turn,
  beds,
  session,
  label,
  road,
}: {
  script: StopScript;
  /** The steps shown, in order (a skipped Review is not among them). */
  stepIds: string[];
  index: number;
  go: (i: number) => void;
  /** The sequence inside the step showing (an idea's cards). */
  flow: FlowSnapshot | null;
  turn: (dir: 1 | -1) => void;
  /** The stop's beds, kept by the page under the deck. */
  beds: BoardSound;
  session: string;
  /** The stop's title, for now playing. */
  label: string;
  /** The road's stops in order, for the controller's queue. */
  road: RoadStop[];
}) {
  const progress = useProgress();
  const scholar = !!progress && readerMode(progress) === "scholar";
  // arriving from the stop before, by itself: no welcome back
  // (set on arrival, so the server's page and the first render agree)
  const [onward, setOnward] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [part, setPart] = useState(0);
  // how far into the part, in ms; a restart of the same part bumps `take`
  const [into, setInto] = useState(0);
  const [take, setTake] = useState(0);
  const intoRef = useRef(0);

  const partsOf = (i: number) =>
    (script[stepIds[i]] ?? []).filter(
      (p) =>
        p.kind !== "clip" ||
        ((!p.welcome || !onward) &&
          (!p.mode || p.mode === (scholar ? "scholar" : "explorer"))),
    );
  const parts = partsOf(index);

  // a new step starts at its first part
  const [atStep, setAtStep] = useState(index);
  if (atStep !== index) {
    setAtStep(index);
    setPart(0);
    setInto(0);
  }

  // the stop's whole length and how far through it, for the ring
  const lengths = stepIds.map((_, i) =>
    partsOf(i).reduce((t, p) => t + length(p), 0),
  );
  const total = lengths.reduce((a, b) => a + b, 0);
  const before =
    lengths.slice(0, index).reduce((a, b) => a + b, 0) +
    parts.slice(0, part).reduce((t, p) => t + length(p), 0);
  const done = total ? Math.min(1, (before + into) / total) : 0;

  // the controller: now playing, and the road as its queue
  const player = useRef<soundCtl.Player>(null);
  // a control elsewhere plays this render's start, not the first one's
  const startNow = useRef(() => {});
  const ours = (now: NonNullable<soundCtl.SoundState["now"]>) =>
    now.source === "path" && now.label === label;
  player.current ??= {
    source: "path",
    label,
    play: () => startNow.current(),
    pause: () => setPlaying(false),
  };
  useEffect(() => {
    const p = player.current!;
    return () => soundCtl.release(p);
  }, []);
  useEffect(() => {
    soundCtl.playing(player.current!, playing);
  }, [playing]);
  // a stop with no road after it (a side stop) just ends
  const goOnRef = useRef<() => void>(() => setPlaying(false));
  useEffect(() => {
    const at = road.findIndex((s) => s.id === session);
    if (at < 0) return;
    soundCtl.setQueue(
      road.map(({ id, label, href }) => ({ id, label, href })),
      at,
      (item) => {
        rememberPlayOn(item.id);
        beds.handOff();
        // the next stop along the board, as Reflect's button goes
        const button = document.querySelector<HTMLButtonElement>(
          `[data-go-on="${item.id}"]`,
        );
        if (button) button.click();
        else if (item.href) location.assign(item.href);
      },
    );
    goOnRef.current = () => {
      if (!soundCtl.step(1)) setPlaying(false);
    };
    // the queue is set once per stop; handOff reads the beds when called
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [road, session]);

  /** From a tap: the beds and the voice may start. */
  function start() {
    beds.start();
    const el = voice();
    // an iPhone opens the element only inside the tap: start the part's
    // file here (the effect then seeks it), and every stop after reuses it
    const p = parts[part];
    if (p && p.kind !== "pause") {
      const src = new URL(mediaUrl(p.src), location.href).href;
      if (el.src !== src) el.src = src;
      void el.play().catch(() => {});
    }
    // one voice at a time: whatever else was playing stops
    const now = soundCtl.getSound().now;
    if (now?.playing && !ours(now)) soundCtl.toggle();
    soundCtl.claim(player.current!);
    setPlaying(true);
  }

  // a new step, or a move inside one, starts its part from the top
  useEffect(() => {
    intoRef.current = 0;
  }, [index]);

  // arriving by itself from the stop before: play on
  useEffect(() => {
    try {
      if (sessionStorage.getItem(PLAY_ON) !== session) return;
      sessionStorage.removeItem(PLAY_ON);
    } catch {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is only readable after hydration
    setOnward(true);
    start();
    // once, on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mix = soundCtl.useSound();
  const voiceLevel = soundCtl.level("voice", mix);
  // and when something else starts (a quote's Listen), the stop pauses
  const elsewhere = !!mix.now && !ours(mix.now);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- following the controller, an outside store
    if (elsewhere) setPlaying(false);
  }, [elsewhere]);
  useEffect(() => {
    startNow.current = start;
  });

  function nextStep() {
    const id = stepIds[index];
    // the Scholar answers the questions before going on
    if (scholar && id.startsWith("check-") && flow?.wait) {
      setPlaying(false);
      return;
    }
    if (index < stepIds.length - 1) go(index + 1);
    else goOnRef.current();
  }

  // play the part where the player is
  useEffect(() => {
    if (!playing) return;
    const p = parts[part];
    if (!p) {
      const t = window.setTimeout(nextStep, GAP_MS);
      return () => window.clearTimeout(t);
    }
    const from = intoRef.current;
    // pause() fires one more timeupdate: a part ends once, never skips the next
    let ended = false;
    const onEnd = () => {
      if (ended) return;
      ended = true;
      intoRef.current = 0;
      setInto(0);
      setPart((n) => n + 1);
    };
    if (p.kind === "pause") {
      const began = performance.now() - from;
      const id = window.setInterval(() => {
        const t = performance.now() - began;
        intoRef.current = t;
        setInto(t);
        if (t >= p.ms) {
          window.clearInterval(id);
          onEnd();
        }
      }, 250);
      return () => window.clearInterval(id);
    }
    const el = voice();
    const src = new URL(mediaUrl(p.src), location.href).href;
    const at = ((p.kind === "verses" ? p.start : 0) + from) / 1000;
    const stopAt = p.kind === "verses" ? p.end / 1000 : Infinity;
    if (el.src !== src) el.src = src;
    el.volume = Math.min(1, voiceLevel);
    const seek = () => {
      el.currentTime = at;
      void el.play().catch(() => setPlaying(false));
    };
    if (el.readyState >= 1) seek();
    else el.addEventListener("loadedmetadata", seek, { once: true });
    const tick = () => {
      // a late tick after the part ended must not set the next part's start
      if (ended) return;
      const t = el.currentTime * 1000 - (p.kind === "verses" ? p.start : 0);
      intoRef.current = Math.max(0, t);
      setInto(intoRef.current);
      if (el.currentTime >= stopAt) {
        el.pause();
        onEnd();
      }
    };
    // a clip that will not load is passed over, not waited on
    const skip = () => onEnd();
    el.addEventListener("timeupdate", tick);
    el.addEventListener("ended", onEnd);
    el.addEventListener("error", skip);
    return () => {
      el.removeEventListener("loadedmetadata", seek);
      el.removeEventListener("timeupdate", tick);
      el.removeEventListener("ended", onEnd);
      el.removeEventListener("error", skip);
      el.pause();
    };
    // a part plays once per take; the level follows below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, index, part, take]);

  useEffect(() => {
    if (voiceEl) voiceEl.volume = Math.min(1, voiceLevel);
  }, [voiceLevel]);

  // an idea's cards turn as its clip goes: card k for its share of the step
  const stepDone = lengths[index]
    ? (before - lengths.slice(0, index).reduce((a, b) => a + b, 0) + into) /
      lengths[index]
    : 0;
  // turned toward the card the voice is on, each time that card changes, so
  // a back as well as an on; a card the reader turns by hand stays put
  const cards = flow?.count ?? 0;
  const want =
    cards > 1 ? Math.min(cards - 1, Math.floor(stepDone * cards)) : -1;
  const target = useRef<{ step: number; want: number; reached: boolean }>(null);
  useEffect(() => {
    if (!playing || !stepIds[index]?.startsWith("read-")) return;
    if (want < 0 || flow?.at === undefined) return;
    const t = target.current;
    if (!t || t.step !== index || t.want !== want)
      target.current = { step: index, want, reached: false };
    const aim = target.current!;
    if (aim.reached) return;
    if (flow.at < want && flow.more) turn(1);
    else if (flow.at > want && flow.back) turn(-1);
    else aim.reached = true;
  }, [playing, index, stepIds, flow, want, turn]);

  function restart(to: number) {
    intoRef.current = 0;
    setInto(0);
    setPart(to);
    setTake((n) => n + 1);
  }
  function back() {
    if (into > 2000 || part === 0) {
      if (part === 0 && into <= 2000 && index > 0) return go(index - 1);
      return restart(part);
    }
    restart(part - 1);
  }
  function on() {
    if (part < parts.length - 1) return restart(part + 1);
    nextStep();
  }

  return (
    <>
      {/* the stop's voice and beds are Myrtle's own, on the media host: while
          it is down the note takes their place (media-fail-soft) */}
      <ListeningResting foot />
      <span
        className="flex items-center gap-1 font-ui"
        data-side-action
        data-listen
      >
        <span className="contents max-sm:[&>button]:hidden">
          <PlayRing
            playing={playing}
            done={done}
            onPlay={start}
            onPause={() => setPlaying(false)}
            onPrev={back}
            onNext={on}
            prevLabel="Back a part"
            nextLabel="On a part"
            where="Where in this stop"
            time={`${clock(before + into)} of ${clock(total)}`}
          />
        </span>
        {(beds.music || beds.scene) && (
          <SoundMix
            id="stop-sound"
            heading="Under the stop"
            end
            mix={beds.mix}
            onLevel={beds.setLevel}
            music={beds.music}
            sound={beds.scene}
            draft={beds.draft}
            playing={beds.started}
          />
        )}
      </span>
      {beds.note && (
        // bottom left, over the empty page above the foot bar (mock C)
        <MusicNote
          piece={beds.note.piece}
          shown={beds.note.shown}
          className="pointer-events-none fixed bottom-20 left-4 sm:absolute"
        />
      )}
    </>
  );
}

function rememberPlayOn(id: string) {
  try {
    sessionStorage.setItem(PLAY_ON, id);
  } catch {}
}
