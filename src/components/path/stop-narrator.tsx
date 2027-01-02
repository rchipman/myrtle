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
 * At a check or a Review the questions are read too (questions-read-aloud,
 * lib/question-reader), on this same player: it waits there for the answer
 * and never moves the reader on; the reader's Continue takes it on with them.
 *
 * One audio element for the whole visit: an iPhone lets a page play only
 * an element first played inside a tap, so every stop reuses it.
 *
 * Follow along (path-narration-follow-along, on unless the reader turns it
 * off): the block being read wears the reader's now-verse mark, a verse
 * window lights its verse, the deck turns on to the card holding it (laid
 * out in the order read, path-slides-follow-narration), and the page keeps
 * it in view unless the reader has just scrolled.
 */
import { STAMP_STEP } from "@/lib/progress/slide-reads";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PlayRing } from "@/components/myrtle/play-ring";
import { SoundMix } from "@/components/bible/sound-mix";
import { MusicNote } from "@/components/bible/music-note";
import type { BoardSound } from "./board-sound";
import * as soundCtl from "@/lib/sound/controller";
import { useProgress } from "@/lib/progress/hooks";
import { modeUnset } from "@/lib/progress/checkpoints";
import { readerMode } from "@/lib/progress/rules";
import type { FlowSnapshot } from "@/lib/flow";
import type { NarrationPart, StopScript } from "@/lib/content/stop-narration";
import { mediaUrl } from "@/lib/media";
import { sittingLevels } from "@/lib/sound/reader-level";
import { ListeningResting } from "@/components/myrtle/listening-resting";
import {
  useAiArt,
  useAsides,
  useCaptions,
  useFollowAlong,
  markNarrationOptionsSeen,
  useHideNudity,
  usePictureTalk,
} from "@/lib/prefs";
import {
  joinPieces,
  litAt,
  litKey,
  partFrom,
  partLength,
  samePlace,
  sameStretch,
  versePieces,
  type Lit,
} from "@/lib/path-follow";
import {
  keepInView,
  lightWord,
  unmark,
  wordRanges,
  type WordRanges,
} from "@/lib/follow-words";
import {
  askHere,
  askNext,
  canAsk,
  holdQuestions,
  quietQuestions,
  resumeQuestions,
  stopQuestions,
  useQuestionReader,
} from "@/lib/question-reader";
import { NarrationCaption, type Caption } from "./narration-caption";
import { kept, useOptionsAsk } from "@/lib/narration-options";
import { useKeepScreenOn } from "@/lib/use-keep-screen-on";
import { NarratedPicture } from "./narrated-picture";
import { openVoice, voice, voiceIfMade } from "./narrator-voice";
import { reducedMotion, takeListen } from "@/lib/path-travel";

/** The next stop to start by itself, kept for the move along the board. */
const PLAY_ON = "myrtle:path-play-on";
/** The clock, for timestamps read in effects and handlers. */
const nowMs = () => Date.now();
/** A breath between one step and the next (path-narration-pauses). */
const GAP_MS = 1200;
/** On the stamp slide the gap leaves the stamp its moment: this long for it to
 * begin, then until the passport has set itself down. */
const STAMP_GAP_MS = 2500;
/** How long the reader's own scrolling holds the page still. */
const HANDS_OFF_MS = 5000;

/** The deck's slide up (SessionSteps): a Play from the board speaks as it lands. */
const LAND_MS = 520;

/** A step's parts less the breaths left with nothing to breathe between
 * (a welcome or another mode's clip left out beside them). */
export function unbreathed(parts: NarrationPart[]) {
  return parts.filter(
    (p, i) =>
      p.kind !== "pause" ||
      !p.breath ||
      (i > 0 &&
        i < parts.length - 1 &&
        parts[i - 1].kind !== "pause" &&
        parts[i + 1].kind !== "pause"),
  );
}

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
  toTop,
  flow,
  turn,
  seek,
  beds,
  session,
  label,
  road,
}: {
  /** A part picked from the stop's parts list: the step, its slide's name
   * (a reading's ref) and a count that changes with each pick. */
  seek?: { step: number; name?: string; n: number };
  script: StopScript;
  /** The steps shown, in order (a skipped Review is not among them). */
  stepIds: string[];
  index: number;
  go: (i: number) => void;
  /** To the first step's first slide (a Play from the board). */
  toTop: () => void;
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
  // no mode chosen yet: the first checkpoint offers the choice, and the
  // narration waits there for it rather than playing past (quiz-invite)
  const unchosen = !!progress && modeUnset(progress);
  // arriving from the stop before, by itself: no welcome back
  // (set on arrival, so the server's page and the first render agree)
  const [onward, setOnward] = useState(false);
  const [playing, setPlaying] = useState(false);
  // Next keeps a page it leaves mounted but hidden and runs its effects again
  // when it shows: the narrator stops as the page hides, so a stop shown
  // again from Back never speaks, or goes on, by itself (release-2-review-code M1)
  useLayoutEffect(() => () => setPlaying(false), []);
  const [part, setPart] = useState(0);
  // how far into the part, in ms; a restart of the same part bumps `take`
  const [into, setInto] = useState(0);
  const [take, setTake] = useState(0);
  // the part the browser would not play (narration-stalls-mid-stop): the
  // caption band says to tap, and Play starts this same part
  const [blocked, setBlocked] = useState("");
  // the caption id slid away at the reader's next action while the narration
  // waits (narration-caption-away-on-wait); Play brings the next part's back
  const [away, setAway] = useState("");
  const warmed = useRef<HTMLAudioElement | null>(null);
  const intoRef = useRef(0);
  // which part and take intoRef was last written for: a part starts part-way
  // only from its own place (a pause, then Play), never from a late tick of
  // the part before it, which can land after that part ended and before the
  // next one starts (narration-step-start-clipped: a breath's tick seeked the
  // next clip 1.5 s in)
  const intoFor = useRef("");
  const partKey = `${index}|${part}|${take}`;
  // the stop has been played this visit: what it reads may be marked
  const [heard, setHeard] = useState(false);
  const following = useFollowAlong();
  const aiArt = useAiArt();
  const hideNudity = useHideNudity();
  // what the narration includes (narration-options)
  const pictureTalk = usePictureTalk();
  const asidesOn = useAsides();
  const captions = useCaptions();
  // a reader who has not yet seen the choices is asked, once (narration-options)
  const ask = useOptionsAsk();

  const includes = {
    aiArt,
    hideNudity,
    pictureTalk,
    asidesOn,
  };
  const partsOf = (i: number, opts = includes) => {
    const { aiArt, hideNudity, pictureTalk, asidesOn } = opts;
    const all = (script[stepIds[i]] ?? []).filter(
      (p) =>
        // the options line and its stop, only for a reader still to be asked
        (p.kind === "verses" || !p.options || ask) &&
        (p.kind !== "clip" ||
          ((!p.options || ask) &&
            (!p.welcome || !onward) &&
            (!p.mode || p.mode === (scholar ? "scholar" : "explorer")) &&
            // the Explorer's line is for one who chose to explore, not
            // one still to be offered the choice
            !(unchosen && p.mode === "explorer") &&
            // the mode offer, for one still to be offered the choice
            (!p.unchosen || unchosen) &&
            // the opening's picture as shown: its sketch, or its painting
            // with AI art off (slide-art-narration)
            (!p.view || p.view === (aiArt === "off" ? "plain" : "ai")) &&
            // and its nudity swap's own part, where it has one
            (p.modest === undefined || p.modest === hideNudity) &&
            // what the reader left out (narration-options)
            kept(p, { pictureTalk, asides: asidesOn }))),
    );
    return joinPieces(unbreathed(all));
  };
  const parts = partsOf(index);
  // the narrator and the readers as loud as each other: on this one element
  // a reader can't be raised, so the stop's clips play softer by the widest
  // gap (narrator-reader-loudness-match, reader-level.ts)
  const sitting = sittingLevels(
    Object.values(script)
      .flat()
      .map((p) => (p.kind === "verses" ? p.gainDb : 0)),
  );

  // a path with no options line of its own: the panel on the first slide was
  // there, and Play counts as having seen it (narration-options)
  const hasOptionsLine = Object.values(script).some((st) =>
    st.some((p) => p.kind === "clip" && p.options),
  );
  useEffect(() => {
    if (ask && playing && !hasOptionsLine) markNarrationOptionsSeen();
  }, [ask, playing, hasOptionsLine]);

  // a new step starts at its first part
  const [atStep, setAtStep] = useState(index);
  if (atStep !== index) {
    setAtStep(index);
    setPart(0);
    setInto(0);
  }

  // the reader's choice of a mode while the offer is said takes the offer
  // out of the parts: what plays starts again from the step's first part
  // (narration-quiz-invite-voice)
  const [wasUnchosen, setWasUnchosen] = useState(unchosen);
  if (wasUnchosen !== unchosen) {
    setWasUnchosen(unchosen);
    setPart(0);
    setInto(0);
    setTake((t) => t + 1);
  }

  // the questions of a check or a Review, on this same player
  const mix = soundCtl.useSound();
  const voiceLevel = soundCtl.level("voice", mix);
  const q = useQuestionReader({ volume: voiceLevel * sitting.narrator });
  const speaking = playing || q.playing;
  useKeepScreenOn(speaking);
  const stepEl = () => document.getElementById(stepIds[index] ?? "");

  // the stop's whole length and how far through it, for the ring
  const lengths = stepIds.map((_, i) =>
    partsOf(i).reduce((t, p) => t + partLength(p), 0),
  );
  const total = lengths.reduce((a, b) => a + b, 0);
  const before =
    lengths.slice(0, index).reduce((a, b) => a + b, 0) +
    parts.slice(0, part).reduce((t, p) => t + partLength(p), 0);
  const done = total ? Math.min(1, (before + into) / total) : 0;

  // paused, the part holds the voice's own place, not the last timeupdate's,
  // so the caption's lit word stays the one heard (narration-captions)
  const partNow = useRef<{ p?: NarrationPart; key: string }>({ key: "" });
  useEffect(() => {
    partNow.current = { p: parts[part], key: partKey };
  });
  function hold() {
    holdQuestions();
    const { p, key } = partNow.current;
    const voiceEl = voiceIfMade();
    if (voiceEl && p && p.kind !== "pause") {
      intoFor.current = key;
      intoRef.current = Math.max(0, voiceEl.currentTime * 1000 - partFrom(p));
    }
    setPlaying(false);
  }

  // what the narration includes changed while the stop is open: the voice
  // stays on the words it was saying, wherever the parts now put them (an
  // idea's pieces are one part with its pictures left out)
  const had = useRef(includes);
  const includesKey = JSON.stringify(includes);
  useLayoutEffect(() => {
    const was = partsOf(index, had.current);
    had.current = includes;
    if (!part && !intoRef.current) return;
    const ms = intoFor.current === partKey ? intoRef.current : 0;
    const to = samePlace(was, part, ms, parts);
    const a = was[part];
    const b = parts[to.part];
    // the same part from the same place to the same end: it plays on
    // untouched (a piece joined to the next one ends later than it did)
    if (to.part === part && a && b && sameStretch(a, b)) return;
    intoFor.current = `${index}|${to.part}|${take + 1}`;
    intoRef.current = to.into;
    setInto(to.into);
    setPart(to.part);
    setTake((n) => n + 1);
    // once for each change of what is included
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includesKey]);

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
    pause: () => hold(),
  };
  useEffect(() => {
    const p = player.current!;
    return () => soundCtl.release(p);
  }, []);
  useEffect(() => {
    soundCtl.playing(player.current!, speaking);
  }, [speaking]);
  // the lock screen, headphones and media keys (sound-beds-screen-lock), as
  // the reader has: the stop's name, play and pause, and the road's next
  // and previous stop
  useEffect(() => {
    // from the first Play until the stop goes: a paused stop keeps its Play
    if (!heard || !road.length || !("mediaSession" in navigator)) return;
    const media = navigator.mediaSession;
    media.metadata = new MediaMetadata({ title: label, artist: "Myrtle" });
    const handlers: [MediaSessionAction, () => void][] = [
      ["play", () => startNow.current()],
      ["pause", () => hold()],
      ["nexttrack", () => void soundCtl.step(1)],
      ["previoustrack", () => void soundCtl.step(-1)],
    ];
    for (const [a, f] of handlers) media.setActionHandler(a, f);
    return () => {
      for (const [a] of handlers) media.setActionHandler(a, null);
    };
  }, [heard, label, road.length]);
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
        // the next stop along the board, as the stop's last button goes
        const button = document.querySelector<HTMLButtonElement>(
          `[data-go-on="${item.id}"]`,
        );
        if (button) button.click();
        else if (item.href) location.assign(item.href);
      },
    );
    goOnRef.current = () => {
      // taken on or not, this stop is done playing
      soundCtl.step(1);
      setPlaying(false);
    };
    // the queue is set once per stop; handOff reads the beds when called
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [road, session]);

  /** From a tap: the beds and the voice may start. */
  function start() {
    beds.start();
    // at a question: its held line goes on, or it is read again
    if (q.lines.length || (part >= parts.length && canAsk(stepEl()))) {
      openVoice();
      const now = soundCtl.getSound().now;
      if (now?.playing && !ours(now)) soundCtl.toggle();
      soundCtl.claim(player.current!);
      setHeard(true);
      if (resumeQuestions() || askHere(stepEl())) return;
    }
    const el = voice();
    // at a stop for the reader (the reflect stop), Play goes on past it
    const at =
      parts[part]?.kind === "pause" && parts[part].wait ? part + 1 : part;
    if (at !== part) {
      intoRef.current = 0;
      setInto(0);
      setPart(at);
    }
    // an iPhone opens the element only inside the tap: start the part's
    // file here (the effect then seeks it), and every stop after reuses it
    const p = parts[at];
    if (p && p.kind !== "pause") {
      const src = new URL(mediaUrl(p.src), location.href).href;
      if (el.src !== src) el.src = src;
      // a file that failed to load is asked for again
      else if (el.error) el.load();
      void el.play().catch(() => {});
    }
    // one voice at a time: whatever else was playing stops
    const now = soundCtl.getSound().now;
    if (now?.playing && !ours(now)) soundCtl.toggle();
    soundCtl.claim(player.current!);
    setBlocked("");
    setAway("");
    setPlaying(true);
    setHeard(true);
  }

  // a new step, or a move inside one, starts its part from the top
  useEffect(() => {
    intoRef.current = 0;
  }, [index]);

  // arriving by itself from the stop before: play on. Kept until it plays,
  // as Play from the board is: development mounts twice, and the hide
  // cleanup above would pause a start made on the first mount
  const arriving = useRef(false);
  useEffect(() => {
    if (!arriving.current) {
      try {
        if (sessionStorage.getItem(PLAY_ON) !== session) return;
        sessionStorage.removeItem(PLAY_ON);
      } catch {
        return;
      }
      arriving.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is only readable after hydration
      setOnward(true);
    }
    const t = window.setTimeout(() => {
      arriving.current = false;
      startNow.current();
    }, 0);
    return () => window.clearTimeout(t);
    // once, on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Play pressed on the board (path-narration-play-from-stepper): the stop
  // starts from its first step, welcome and all, once the deck has slid up,
  // even on a page Next kept from an earlier visit, left mid-way.
  // (kept until it plays: a development double-run must not lose it)
  const listening = useRef(false);
  const seekDone = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!listening.current && takeListen(session)) {
      listening.current = true;
      setPlaying(false);
      setOnward(false);
      setPart(0);
      setInto(0);
      intoRef.current = 0;
      toTop();
      // a part picked from the list on the earlier visit is done with
      seekDone.current = seek?.n;
    }
    if (!listening.current) return;
    const t = window.setTimeout(
      () => {
        listening.current = false;
        startNow.current();
      },
      reducedMotion() ? 0 : LAND_MS,
    );
    return () => window.clearTimeout(t);
    // once, on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** What a part plays at: the voice level, its reader's or the narrator's
   * share of it. */
  const levelOf = (p?: NarrationPart) =>
    Math.min(
      1,
      voiceLevel *
        (p?.kind === "verses" ? sitting.reading(p.gainDb) : sitting.narrator),
    );
  const partLevel = levelOf(parts[part]);
  // and when something else starts (a quote's Listen), the stop pauses
  const elsewhere = !!mix.now && !ours(mix.now);
  useEffect(() => {
    if (!elsewhere) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- following the controller, an outside store
    setPlaying(false);
    holdQuestions();
  }, [elsewhere]);
  useEffect(() => {
    startNow.current = start;
  });
  // the reader moves on from the questions: the narrator goes with them
  const askedOn = useRef(false);
  useEffect(() => {
    const on = askedOn.current;
    stopQuestions();
    if (on) startNow.current();
  }, [index]);
  useEffect(() => {
    askedOn.current = q.on;
  });

  // the step's end reads the page as it is then: a checkpoint's questions
  // are known only once its step shows
  const nextStepRef = useRef(() => {});
  function nextStep() {
    const id = stepIds[index];
    // the Scholar answers the questions before going on; every reader
    // answers a Review that is due, all of it, before Reflect
    // (path-narration-every-slide)
    const voiced = canAsk(stepEl());
    if (
      (scholar &&
        id.startsWith("check-") &&
        (flow?.wait || (voiced && flow?.more))) ||
      (unchosen && id.startsWith("check-")) ||
      (id === "review" && (flow?.wait || flow?.more))
    ) {
      setPlaying(false);
      if (playing && voiced && !unchosen) askNext(stepEl());
      return;
    }
    if (index < stepIds.length - 1) go(index + 1);
    else goOnRef.current();
  }
  useEffect(() => {
    nextStepRef.current = nextStep;
  });

  // play the part where the player is
  useEffect(() => {
    if (!playing) return;
    const p = parts[part];
    if (!p) {
      const stamp = stepIds[index] === STAMP_STEP;
      let t = 0;
      const on = () => {
        if (stamp && document.querySelector('[role="dialog"][aria-modal]'))
          t = window.setTimeout(on, 500);
        else nextStepRef.current();
      };
      t = window.setTimeout(on, stamp ? STAMP_GAP_MS : GAP_MS);
      return () => window.clearTimeout(t);
    }
    const from = intoFor.current === partKey ? intoRef.current : 0;
    const mark = (t: number) => {
      intoFor.current = partKey;
      intoRef.current = t;
    };
    // pause() fires one more timeupdate: a part ends once, never skips the next
    let ended = false;
    const onEnd = () => {
      if (ended) return;
      ended = true;
      intoRef.current = 0;
      setInto(0);
      setPart((n) => n + 1);
    };
    // a stop for the reader (the reflect stop): the player waits for Play,
    // which goes on from the part after it
    if (p.kind === "pause" && p.wait) {
      // the choices have been said: not asked again (narration-options)
      if (p.options) markNarrationOptionsSeen();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the script says wait
      setPlaying(false);
      return;
    }
    if (p.kind === "pause") {
      const began = performance.now() - from;
      // the ring moves on a tick; the pause ends on time (a breath is short)
      const id = window.setInterval(() => {
        if (ended) return;
        const t = performance.now() - began;
        mark(t);
        setInto(t);
      }, 250);
      const done = window.setTimeout(onEnd, Math.max(0, p.ms - from));
      return () => {
        window.clearInterval(id);
        window.clearTimeout(done);
      };
    }
    const el = voice();
    const src = new URL(mediaUrl(p.src), location.href).href;
    const at = (partFrom(p) + from) / 1000;
    const stopAt = p.end === undefined ? Infinity : p.end / 1000;
    if (el.src !== src) el.src = src;
    el.volume = levelOf(p);
    // a part change never ends in a pause the reader didn't ask for
    // (narration-stalls-mid-stop): this effect's own part is waited on until
    // its file has the place and enough data, played, and an AbortError (a
    // reload or seek cutting in, a far chapter file still loading) is tried
    // once more. A refusal that stays (the browser wanting a tap, a reading
    // that will not load) pauses on this part and says so in the caption
    // band; Play then starts this same part, and none is skipped.
    let gone = false;
    const note = (what: string, e: unknown) =>
      console.warn(`narrator ${what}:`, (e as Error)?.name ?? e, {
        part: p.kind,
        before: parts[part - 1]?.kind,
        after: parts[part + 1]?.kind,
      });
    const giveUp = (e: unknown) => {
      if (gone) return;
      note("held on a part", e);
      setBlocked(partKey);
      setPlaying(false);
    };
    const ready = () =>
      new Promise<void>((done) => {
        const ok = () => el.readyState >= 3 && !el.seeking;
        if (ok()) return done();
        const events = ["canplay", "seeked", "loadeddata"];
        const finish = () => {
          window.clearTimeout(t);
          for (const ev of events) el.removeEventListener(ev, check);
          done();
        };
        const check = () => ok() && finish();
        // play() itself waits for data: past a slow load, try it anyway
        const t = window.setTimeout(finish, 8000);
        for (const ev of events) el.addEventListener(ev, check);
        offReady = finish;
      });
    let offReady = () => {};
    const begin = async (retry: boolean): Promise<void> => {
      try {
        if (el.readyState < 1)
          await new Promise<void>((done, fail) => {
            const loaded = () => {
              window.clearTimeout(t);
              done();
            };
            // a file that never answers holds on this part, not for ever
            const t = window.setTimeout(() => {
              el.removeEventListener("loadedmetadata", loaded);
              fail(new Error("no metadata"));
            }, 15000);
            offMeta = () => {
              window.clearTimeout(t);
              el.removeEventListener("loadedmetadata", loaded);
            };
            el.addEventListener("loadedmetadata", loaded, { once: true });
          });
        if (gone) return;
        if (Math.abs(el.currentTime - at) > 0.05) el.currentTime = at;
        await ready();
        if (gone) return;
        await el.play();
      } catch (e) {
        if (gone) return;
        if (retry && (e as Error)?.name === "AbortError") {
          note("play interrupted, trying again", e);
          return begin(false);
        }
        giveUp(e);
      }
    };
    let offMeta = () => {};
    void begin(true);
    // the reading after this part's file, warmed while this plays
    const next = parts.slice(part + 1).find((q) => q.kind !== "pause");
    if (next?.kind === "verses") {
      const warm = new URL(mediaUrl(next.src), location.href).href;
      if (warm !== src && warmed.current?.src !== warm) {
        const a = new Audio();
        a.preload = "auto";
        a.src = warm;
        warmed.current = a;
      }
    }
    // a piece of a clip stops in the short silence before the next slide's
    // words: timeupdate comes too seldom (4 a second) to land there
    let cut = 0;
    const tick = () => {
      // a late tick after the part ended must not set the next part's start
      if (ended) return;
      const t = el.currentTime * 1000 - partFrom(p);
      mark(Math.max(0, t));
      setInto(intoRef.current);
      if (el.currentTime >= stopAt) {
        el.pause();
        onEnd();
      } else if (p.kind === "clip" && stopAt - el.currentTime < 0.6) {
        window.clearTimeout(cut);
        cut = window.setTimeout(
          tick,
          ((stopAt - el.currentTime) * 1000) / el.playbackRate,
        );
      }
    };
    // a narrator clip that will not load is passed over, not waited on; a
    // reading that will not is held on, never skipped
    const skip = (e: Event) => (p.kind === "verses" ? giveUp(e) : onEnd());
    el.addEventListener("timeupdate", tick);
    el.addEventListener("ended", onEnd);
    el.addEventListener("error", skip);
    return () => {
      gone = true;
      window.clearTimeout(cut);
      offMeta();
      offReady();
      el.removeEventListener("timeupdate", tick);
      el.removeEventListener("ended", onEnd);
      el.removeEventListener("error", skip);
      el.pause();
    };
    // a part plays once per take; the level follows below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, index, part, take]);

  useEffect(() => {
    const voiceEl = voiceIfMade();
    if (voiceEl) voiceEl.volume = partLevel;
  }, [partLevel]);

  // an idea's cards turn as its clip goes: card k for its share of the step
  const stepDone = lengths[index]
    ? (before - lengths.slice(0, index).reduce((a, b) => a + b, 0) + into) /
      lengths[index]
    : 0;
  // turned on to the card the voice is on, each time that card changes; a
  // card the reader turns by hand stays put
  const cards = flow?.count ?? 0;
  // following, a quote's card is turned to (held still until the page says
  // which card that is); else the card for the voice's share of the step
  // a breath (path-narration-pauses) holds what was just said: its marks,
  // its caption and the deck stay as they were at its last word
  const held = part > 0 && parts[part]?.kind === "pause";
  const saidAt = held ? part - 1 : part;
  const saidInto = held ? partLength(parts[saidAt]) : into;
  const lit = following && heard ? litAt(parts[saidAt], saidInto) : null;
  // the part too: clips read one after another from the same block (the
  // welcome, the arc's opening, the picture) each map their own words
  const litOn = lit ? `${index}|${saidAt}|${litKey(lit)}` : "";
  const litBlock = lit ? `${index}|${lit.at}` : "";
  // where the lit block sits in the deck: its card, or for the idea read
  // across its cards, each card's share of the clip by its words
  const [place, setPlace] = useState<{
    on: string;
    card: number;
    shares?: Array<{ card: number; upTo: number }>;
  }>();
  const here = place?.on === litBlock ? place : undefined;
  const p = parts[saidAt];
  const byTime = Math.min(cards - 1, Math.floor(stepDone * cards));
  const want =
    cards < 2
      ? -1
      : p?.kind === "clip" && p.card !== undefined
        ? // a picture's description holds the card the picture is on
          Math.min(cards - 1, p.card)
        : !lit
          ? // following a part shown elsewhere on the page, the deck holds
            following && heard && p && p.kind !== "pause" && p.at
            ? -1
            : byTime
          : !here
            ? -1
            : here.shares && p?.kind === "clip"
              ? Math.min(
                  cards - 1,
                  onPiece(
                    p,
                    (
                      here.shares.find(
                        (s) => (partFrom(p) + saidInto) / p.ms < s.upTo,
                      ) ?? here.shares.at(-1)!
                    ).card,
                  ),
                )
              : here.card >= 0
                ? Math.min(cards - 1, here.card)
                : byTime;
  // what is being read, and until when the reader's own scrolling holds still
  const spotRef = useRef<HTMLElement>(null);
  const handsOff = useRef(0);
  const litRef = useRef<Lit | null>(null);
  // the words of what is marked, found on the page once per marked part
  const wordsOn = useRef<{ on: string; at: WordRanges } | null>(null);
  useEffect(() => {
    litRef.current = lit;
  });
  const target = useRef<{
    step: number;
    want: number;
    rewind: number;
    reached: boolean;
  }>(null);
  // the reader took the voice back a part: the deck goes back with it, even
  // to the card it is aiming for already
  const rewound = useRef(false);
  const [rewind, setRewind] = useState(0);
  // the reader leads, the narrator follows (narration-follows-slide-skip):
  // a move to another slide that the narrator did not make itself (Continue
  // or Back, a swipe, the dots, a key) takes the voice to that slide's own
  // first line, playing or paused (paused, Play then starts there)
  const narratorTurned = useRef(0);
  const sawAt = useRef(flow?.at);
  const flowAtNow = useRef(flow?.at);
  const arrivedAt = useRef(0);
  const seekedAt = useRef(0);
  function markSeek() {
    seekedAt.current = nowMs();
  }
  /** The voice goes to the first words of the card the reader is on. */
  function followCard(at: number, was: number) {
    // the narrator's own turn: to the card the voice is on, or on the way
    // there; anything else is the reader's
    const turning = nowMs() - narratorTurned.current < 1500;
    if (
      at === want ||
      (turning &&
        want >= 0 &&
        at >= Math.min(was, want) &&
        at <= Math.max(was, want))
    )
      return;
    const step = document.getElementById(stepIds[index] ?? "");
    const hit = step && partAtCard(parts, step, at);
    if (!hit) return;
    // the narrator's own aim is the reader's slide now
    if (target.current) target.current.reached = true;
    rewound.current = false;
    intoFor.current = `${index}|${hit.part}|${take + 1}`;
    intoRef.current = hit.ms;
    setInto(hit.ms);
    setPart(hit.part);
    setTake((n) => n + 1);
  }
  const followRef = useRef(followCard);
  useEffect(() => {
    flowAtNow.current = flow?.at;
    followRef.current = followCard;
  });
  // arriving at a step: it starts at its first part; but a deck kept on a
  // card from before (Back from the step after) is followed to that card
  // once the page has published the step's own position, never over a part
  // just picked from the list
  useEffect(() => {
    arrivedAt.current = nowMs();
    sawAt.current = flow?.at;
    const t = window.setTimeout(() => {
      const at = flowAtNow.current;
      if (at && nowMs() - seekedAt.current > 1500) followRef.current(at, at);
    }, 350);
    return () => window.clearTimeout(t);
    // once for each step shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);
  // a move within the step
  useEffect(() => {
    const was = sawAt.current;
    const at = flow?.at;
    sawAt.current = at;
    if (at === undefined || was === undefined || was === at) return;
    // a step's arrival settles first; a pick from the list is its own move
    if (nowMs() - arrivedAt.current < 400) return;
    if (nowMs() - seekedAt.current < 1500) return;
    followCard(at, was);
    // the reader's move, once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow?.at]);
  useEffect(() => {
    // a step whose slides are a deck: an idea, or Where with its readings
    if (!playing || !/^(read-|where$)/.test(stepIds[index] ?? "")) return;
    if (want < 0 || flow?.at === undefined) return;
    const t = target.current;
    if (!t || t.step !== index || t.want !== want || t.rewind !== rewind)
      target.current = { step: index, want, rewind, reached: false };
    const aim = target.current!;
    if (aim.reached) return;
    // the deck is laid out as it is read (path-slides-follow-narration), so
    // it only ever turns on, unless the reader takes the voice back; a card
    // the reader has turned ahead to stays
    if (flow.at < want && flow.more) {
      narratorTurned.current = nowMs();
      turn(1);
    } else if (flow.at > want && flow.back && rewound.current) {
      narratorTurned.current = nowMs();
      turn(-1);
    } else {
      aim.reached = true;
      rewound.current = false;
      // the card is fitted now: bring what is read into view
      // (the lit block on this card, for an idea read across its cards)
      const spot = spotRef.current;
      const onCard =
        spot && cardOf(spot) !== flow.at
          ? [
              ...document.querySelectorAll<HTMLElement>(
                "[data-said][data-now]",
              ),
            ].find((el) => cardOf(el) === flow.at)
          : spot;
      if (litRef.current && onCard && Date.now() > handsOff.current)
        requestAnimationFrame(() => keepInView(onCard));
    }
  }, [playing, index, stepIds, flow, want, turn, rewind]);

  // follow along: mark what is being read, and keep it in view
  useEffect(() => {
    const hold = () => (handsOff.current = Date.now() + HANDS_OFF_MS);
    const opts = { passive: true } as const;
    window.addEventListener("wheel", hold, opts);
    window.addEventListener("touchmove", hold, opts);
    window.addEventListener("keydown", hold);
    return () => {
      window.removeEventListener("wheel", hold);
      window.removeEventListener("touchmove", hold);
      window.removeEventListener("keydown", hold);
    };
  }, []);
  useEffect(() => {
    unmark();
    spotRef.current = null;
    const now = litRef.current;
    const step = document.getElementById(stepIds[index] ?? "");
    if (!now || !step) return;
    const blocks = [
      ...step.querySelectorAll<HTMLElement>("[data-said]"),
    ].filter((el) => el.dataset.said === now.at);
    let spot: HTMLElement | undefined;
    // a caption's words are in its band: the block it sits by is kept in
    // view, unmarked, so the slide stays plain (narration-captions, mock A)
    const cur = parts[saidAt];
    const quiet = cur?.kind === "clip" && !!cur.caption;
    for (const block of blocks) {
      const verses =
        now.verse === undefined ? [] : versePieces(block, now.verse, now.run);
      const words = !quiet && !verses.length && litInPlace(block, cur);
      if (!quiet)
        block.setAttribute(
          "data-now",
          verses.length ? "verses" : words ? "words" : "",
        );
      for (const v of verses) v.setAttribute("data-now", "");
      // a passage folded away opens to show it
      const fold = block.querySelector("details");
      if (fold && !fold.open) fold.open = true;
      // the verse shown (the other translation's is hidden)
      spot ??= verses.find((v) => v.getClientRects().length) ?? block;
    }
    spotRef.current = spot ?? null;
    const heardHere = wordRanges(parts[part], now, blocks);
    wordsOn.current = { on: litOn, at: heardHere.at };
    // in a deck: turn to its card; an idea's words, card by card, each card
    // when its first word is said (else by its share of the clip's letters)
    const card = blocks.length === 1 ? cardOf(blocks[0]) : -1;
    const sizes = blocks.map((b) => b.textContent?.length ?? 0);
    const total = sizes.reduce((a, b) => a + b, 0);
    const p = parts[part];
    const said = heardHere.blockStart;
    const timed =
      p?.kind === "clip" &&
      said &&
      blocks.every((_, i) => i === 0 || said[i] !== undefined);
    let upTo = 0;
    const shares =
      blocks.length > 1 && total && blocks.every((b) => cardOf(b) >= 0)
        ? blocks.map((b, i) => ({
            card: cardOf(b),
            upTo: timed
              ? i === blocks.length - 1
                ? 1
                : said[i + 1]! / p.ms
              : (upTo += sizes[i] / total),
          }))
        : undefined;
    setPlace({ on: litBlock, card, shares });
    if (spot && playing && Date.now() > handsOff.current) keepInView(spot);
    // marks follow what is read; a pause keeps them, a new step or part moves them
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [litOn]);
  // word by word (path-narration-word-light): the word being said, lit on
  // each frame from the voice's own clock, as the reader lights its words;
  // paused, the word stays lit, and is lit once from where the voice stands
  // when the marks are laid again (Follow along turned back on)
  useEffect(() => {
    if (!following || !heard) return;
    const p = parts[part];
    if (!p || p.kind === "pause") return;
    const el = voice();
    let shown: Range | undefined;
    let line = -1;
    let id = 0;
    const paint = () => {
      const map = wordsOn.current;
      if (map?.on !== litOn) return;
      // paused, the player's own place in the part (a Back or On while
      // paused hasn't moved the voice yet), as the caption reads it
      const ms = playing
        ? el.currentTime * 1000 - partFrom(p)
        : intoRef.current;
      const now = litAt(p, ms);
      // only the word of what is marked (the voice may not have moved on yet)
      const range =
        now && litKey(now) === litKey(litRef.current) && now.word !== undefined
          ? map.at(now.word)
          : undefined;
      if (range === shown) return;
      shown = range;
      lightWord(range);
      // keep the word in view as its line moves, unless the reader scrolls
      if (!range || !playing || Date.now() <= handsOff.current) return;
      const r = range.getBoundingClientRect();
      const top = Math.round(r.top + window.scrollY);
      if (Math.abs(top - line) <= r.height / 2) return;
      line = top;
      const host = range.startContainer.parentElement;
      if (host) keepInView(host, r);
    };
    const frame = () => {
      id = requestAnimationFrame(frame);
      paint();
    };
    id = requestAnimationFrame(playing ? frame : paint);
    return () => cancelAnimationFrame(id);
    // the part being played and what it marks; the parts list is this render's
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, following, heard, index, part, take, litOn]);
  // off, or leaving the stop: no marks left behind
  useEffect(
    () => () => {
      spotRef.current = null;
      unmark();
    },
    [],
  );

  // the narrator's frame, which the slide doesn't show, as a caption over
  // it (narration-captions); the last one kept while the band sinks away
  const frameClip = p?.kind === "clip" && p.caption ? p : undefined;
  // a part held on (the browser would not play it): its band says to tap
  const waiting = blocked === partKey;
  const captionOn = waiting || (captions && heard && !!frameClip);
  const captionId = waiting
    ? `blocked|${partKey}`
    : frameClip
      ? `${index}|${saidAt}|${frameClip.src}`
      : "";
  const [caption, setCaption] = useState<Caption | null>(null);
  if (waiting && caption?.id !== captionId)
    setCaption({ id: captionId, text: "Tap to go on" });
  if (!waiting && frameClip && captionOn && caption?.id !== captionId)
    setCaption({ id: captionId, text: frameClip.text, words: frameClip.words });

  // waiting (paused, or at a stop for the reader), the band stays while the
  // last line is said, then slides away at the next tap or scroll
  const slideAway = !playing && !waiting && captionOn ? captionId : "";
  useEffect(() => {
    if (!slideAway) return;
    const go = () => setAway(slideAway);
    const opts = { passive: true, capture: true } as const;
    const evs = ["pointerdown", "wheel", "touchmove", "keydown"] as const;
    for (const e of evs) window.addEventListener(e, go, opts);
    return () => {
      for (const e of evs) window.removeEventListener(e, go, opts);
    };
  }, [slideAway]);

  // a picture's part (slide-art-fullscreen): the picture rises full screen
  // with the caption over it while it is described, and slides away at the
  // part's end. A tap or Escape skips on to the next part.
  const [closedArt, setClosedArt] = useState("");
  const artPart = p?.kind === "clip" && p.picture ? p : undefined;
  // the swap for a reader who hides artworks with nudity; nothing full
  // screen for a picture AI art off hides (the caption stays on the slide)
  const artFile =
    artPart && hideNudity && artPart.pictureSwap
      ? artPart.pictureSwap
      : artPart?.picture;
  const artHidden =
    aiArt === "off" && /\/art\/(portraits|marks|covers)\//.test(artFile ?? "");
  const artKey = `${captionId}|${take}`;
  const pictureOn =
    following && heard && !!artFile && !artHidden && closedArt !== artKey;
  const [artSrc, setArtSrc] = useState<string | null>(null);
  if (artFile && pictureOn && artSrc !== artFile) setArtSrc(artFile);

  // while the sound menu is open the music note steps aside, so the menu,
  // the note and the caption never pile up (the menu sits above the band)
  const [mixOpen, setMixOpen] = useState(false);
  useEffect(() => {
    const onToggle = (e: Event) => {
      if ((e.target as HTMLElement).id === "stop-sound")
        setMixOpen((e as ToggleEvent).newState === "open");
    };
    document.addEventListener("toggle", onToggle, true);
    return () => document.removeEventListener("toggle", onToggle, true);
  }, []);

  /** To a part of this step, from its top. */
  function restart(to: number) {
    stopQuestions();
    intoRef.current = 0;
    setInto(0);
    setPart(to);
    setTake((n) => n + 1);
  }

  // a part picked from the list: the voice starts at what reads that slide
  // (a reading's lead-in, else the step's start), so it never reads a slide
  // left behind
  useEffect(() => {
    if (!seek || seek.n === seekDone.current) return;
    markSeek();
    const at = seek.name
      ? partsOf(seek.step).findIndex(
          (p) =>
            p.kind !== "pause" &&
            (p.at === `lead:${seek.name}` || p.at === `verse:${seek.name}`),
        )
      : -1;
    // the deck follows the voice back only when the voice leads it (playing,
    // following); otherwise the list has turned the deck itself
    if (playing && following) {
      rewound.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- a pick from the list moves the voice
      setRewind((n) => n + 1);
    }
    restart(Math.max(0, at));
    // each pick once; the parts are this render's
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seek?.n]);

  // Back and On go by the parts that speak, never to a breath or a stop
  const said = (k: number) => !!parts[k] && parts[k].kind !== "pause";
  const saidBefore = (i: number) => {
    for (let k = i - 1; k >= 0; k--) if (said(k)) return k;
    return -1;
  };
  const atQuestion = q.on || q.lines.length > 0;
  function back() {
    // at a question: it is read again
    if (atQuestion) {
      quietQuestions();
      return start();
    }
    rewound.current = true;
    setRewind((n) => n + 1);
    // in a breath or a stop: the part just said, from its top
    if (!said(part)) {
      const k = saidBefore(part);
      if (k >= 0) return restart(k);
      if (index > 0) return go(index - 1);
      return restart(part);
    }
    const before = saidBefore(part);
    if (into > 2000 || before < 0) {
      if (before < 0 && into <= 2000 && index > 0) return go(index - 1);
      return restart(part);
    }
    restart(before);
  }
  function on() {
    // at a question: enough of this; it waits for the answer
    if (atQuestion) return quietQuestions();
    for (let k = part + 1; k < parts.length; k++)
      if (said(k)) return restart(k);
    nextStep();
  }

  // paused in a breath or the reflect stop's wait: the last word said
  const captionClock = () =>
    playing ? voice().currentTime * 1000 : held ? saidInto : intoRef.current;

  return (
    <>
      {/* the stop's voice and beds are Myrtle's own, on the media host: while
          it is down the note takes their place (media-fail-soft) */}
      <ListeningResting foot />
      <NarratedPicture
        src={artSrc}
        caption={captions ? caption : null}
        shown={pictureOn}
        playing={playing}
        moved={take}
        clock={captionClock}
        onPlay={start}
        onPause={hold}
        onClose={() => {
          setClosedArt(artKey);
          on();
        }}
      />
      <NarrationCaption
        tucked
        caption={caption}
        shown={captionOn && !pictureOn && away !== captionId}
        playing={playing}
        moved={take}
        clock={captionClock}
      />
      <span
        className="flex items-center gap-1 font-ui"
        data-side-action
        data-listen
      >
        <span className="contents max-sm:[&>button]:hidden">
          <PlayRing
            playing={speaking}
            done={done}
            onPlay={start}
            onPause={hold}
            onPrev={back}
            onNext={on}
            prevLabel="Back a part"
            nextLabel="On a part"
            where="Where in this step"
            time={`${clock(before + into)} of ${clock(total)}`}
          />
        </span>
        {beds.menu && (
          <SoundMix
            id="stop-sound"
            heading="Under the step"
            end
            clear=".narr-band[data-shown] .atlas-cinema-line"
            bedsOn={beds.started}
            mix={beds.mix}
            onLevel={beds.setLevel}
            music={beds.music}
            sound={beds.scene}
            draft={beds.draft}
            playing={beds.started}
            follow
            paths
          />
        )}
      </span>
      {beds.note && (
        // bottom left, over the empty page above the foot bar (mock C);
        // it steps aside while the narrator's caption is up there
        <MusicNote
          piece={beds.note.piece}
          shown={beds.note.shown && !captionOn && !mixOpen}
          className="pointer-events-none fixed bottom-20 left-4 sm:absolute"
        />
      )}
    </>
  );
}

/**
 * Whether a block read aloud lights its words in place, the word being said
 * alone (narration-captions-polish: no box, no rule, no wash under its
 * lines): a block of reading, not a quote (its verses take their own
 * wash), while a clip with timed words is said, where the browser paints
 * highlights. Otherwise the block's wash stands in.
 */
function litInPlace(block: HTMLElement, p: NarrationPart | undefined) {
  return (
    block.matches(".now-verse") &&
    !block.dataset.said?.startsWith("verse:") &&
    p?.kind === "clip" &&
    !!p.words?.length
  );
}

/**
 * The part that says a deck's card first, and how far into it that card's
 * words begin (a clip read across several cards, as an idea is, starts each
 * card where its block's first word is said, else by its share of the
 * letters). A welcome is skipped: it is said once, at the step's start.
 */
function partAtCard(
  parts: NarrationPart[],
  step: HTMLElement,
  card: number,
): { part: number; ms: number } | null {
  for (let k = 0; k < parts.length; k++) {
    const p = parts[k];
    if (p.kind === "pause" || !p.at || (p.kind === "clip" && p.welcome))
      continue;
    const blocks = [
      ...step.querySelectorAll<HTMLElement>("[data-said]"),
    ].filter((el) => el.dataset.said === p.at);
    const cards = blocks.map(cardOf);
    const i = cards.indexOf(card);
    if (i < 0) continue;
    // an idea in pieces: the one that reads this card, from its top where the
    // card is its first (picture-told-after-its-own-slide)
    if (p.kind === "clip" && p.cards) {
      if (onPiece(p, card) !== card) continue;
      if (card === p.cards[0]) return { part: k, ms: 0 };
    }
    if (i === 0 || p.kind !== "clip") return { part: k, ms: 0 };
    const start = wordRanges(p, { at: p.at }, blocks).blockStart?.[i];
    if (start !== undefined)
      return { part: k, ms: Math.max(0, start - partFrom(p)) };
    const sizes = blocks.map((b) => b.textContent?.length ?? 0);
    const total = sizes.reduce((a, b) => a + b, 0);
    const before = sizes.slice(0, i).reduce((a, b) => a + b, 0);
    const ms = total ? (before / total) * p.ms : 0;
    return { part: k, ms: Math.max(0, ms - partFrom(p)) };
  }
  return null;
}

/** A deck card held to the ones a piece of a clip reads: in the silence at a
 * cut, the deck is on the piece's own slide. */
const onPiece = (p: Extract<NarrationPart, { kind: "clip" }>, card: number) =>
  p.cards ? Math.min(p.cards[1], Math.max(p.cards[0], card)) : card;

/** Which card of its deck an element is on, or -1 outside a deck. */
function cardOf(el: HTMLElement) {
  const card = el.closest('[aria-roledescription="card deck"] [role="group"]');
  return card?.parentElement
    ? [...card.parentElement.children].indexOf(card)
    : -1;
}

function rememberPlayOn(id: string) {
  try {
    sessionStorage.setItem(PLAY_ON, id);
  } catch {}
}
