"use client";
/**
 * A deep dive's sitting read aloud (dive-narration-player), with the Path's
 * own parts: the play ring in Read's floating pill (PlayRing), the
 * narrator's own words in the caption band (NarrationCaption), a picture
 * described full screen (NarratedPicture), and the page's text lit word by
 * word where it stands (the Path's word light: wordRanges, lightWord). The
 * parts come from diveScript (lib/content/dive-narration.ts), in the order
 * heard; after a quiz's invitation its questions are read on this same player
 * (questions-read-aloud, lib/question-reader), each answered before the next,
 * and the essay goes on by itself once all are right. After an interactive
 * part's lead, and a quiz not read, the narrator waits for Play. The reader's Narration settings pick what is
 * said, as on a Path: Pictures described, Captions, Follow along, and which
 * of a picture's views shows (AI art, artworks with nudity).
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PlayRing } from "@/components/myrtle/play-ring";
import { SoundMix } from "@/components/bible/sound-mix";
import { ListeningResting } from "@/components/myrtle/listening-resting";
import {
  NarrationCaption,
  type Caption,
} from "@/components/path/narration-caption";
import { NarratedPicture } from "@/components/path/narrated-picture";
import { openVoice, voice } from "@/components/path/narrator-voice";
import { unbreathed } from "@/components/path/stop-narrator";
import { keepInView, lightWord, unmark, wordRanges } from "@/lib/follow-words";
import type { NarrationPart } from "@/lib/content/stop-narration";
import {
  askNext,
  canAsk,
  holdQuestions,
  quietQuestions,
  resumeQuestions,
  stopQuestions,
  useQuestionReader,
} from "@/lib/question-reader";
import { mediaUrl } from "@/lib/media";
import { sittingLevels } from "@/lib/sound/reader-level";
import { kept } from "@/lib/narration-options";
import { litAt } from "@/lib/path-follow";
import {
  useAiArt,
  useCaptions,
  useFollowAlong,
  useHideNudity,
  usePictureTalk,
} from "@/lib/prefs";
import * as soundCtl from "@/lib/sound/controller";
import { useKeepScreenOn } from "@/lib/use-keep-screen-on";

const length = (p: NarrationPart) =>
  p.kind === "verses" ? p.end - p.start : p.ms;

const clock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const blocksOf = (at: string | undefined) =>
  at ? [...document.querySelectorAll<HTMLElement>(`[data-said="${at}"]`)] : [];

/** The questions a wait stands before, where it is a quiz's. */
function quizAt(parts: NarrationPart[], k: number) {
  const p = parts[k];
  if (p?.kind !== "pause" || !p.wait) return undefined;
  const lead = parts.slice(0, k).findLast((x) => x.kind !== "pause");
  const spot =
    lead?.kind === "clip" ? (lead.near ?? lead.at) : (lead?.at ?? undefined);
  return spot?.endsWith("/quiz") ? blocksOf(spot)[0] : undefined;
}

export function DiveNarrator({
  parts: script,
  label,
}: {
  parts: NarrationPart[];
  /** The sitting, for what is playing ("The story · Moses"). */
  label: string;
}) {
  const aiArt = useAiArt();
  const hideNudity = useHideNudity();
  const pictureTalk = usePictureTalk();
  const captions = useCaptions();
  const following = useFollowAlong();
  const parts = unbreathed(
    script.filter(
      (p) =>
        p.kind !== "clip" ||
        ((!p.view || p.view === (aiArt === "off" ? "plain" : "ai")) &&
          (p.modest === undefined || p.modest === hideNudity) &&
          kept(p, { pictureTalk, asides: true })),
    ),
  );

  const [playing, setPlaying] = useState(false);
  const [part, setPart] = useState(0);
  const [into, setInto] = useState(0);
  const [take, setTake] = useState(0);
  // a picture the reader closed, by part and take: the narrator has moved on
  // from it, and Back to it opens it again
  const [closed, setClosed] = useState("");
  const intoRef = useRef(0);
  const bar = useRef<HTMLDivElement>(null);
  // a dive left while it plays is paused, not picked up again when Next
  // shows its kept page (release-2-review-code M1)
  useLayoutEffect(() => () => setPlaying(false), []);
  soundCtl.useOwnControls(bar);

  const startNow = useRef(() => {});
  const player = useRef<soundCtl.Player>(null);
  player.current ??= {
    source: "dive",
    label,
    play: () => startNow.current(),
    pause: () => {
      setPlaying(false);
      holdQuestions();
    },
  };
  useEffect(() => {
    const p = player.current!;
    return () => {
      soundCtl.release(p);
      unmark();
    };
  }, []);
  const mix = soundCtl.useSound();
  const voiceLevel = soundCtl.level("voice", mix);
  // the narrator and the readers as loud as each other: on this one element
  // a reader can't be raised, so the clips play softer by the widest gap
  // (narrator-reader-loudness-match, reader-level.ts)
  const sitting = sittingLevels(
    parts.map((p) => (p.kind === "verses" ? p.gainDb : 0)),
  );
  const levelOf = (p?: NarrationPart) =>
    Math.min(
      1,
      voiceLevel *
        (p?.kind === "verses" ? sitting.reading(p.gainDb) : sitting.narrator),
    );
  const partLevel = levelOf(parts[part]);
  // a quiz's questions, on this same player: after a right answer's why the
  // next is read, and after the last the essay goes on
  const q = useQuestionReader({
    volume: voiceLevel * sitting.narrator,
    bar,
    settled: () => {
      if (askNext(quizAt(parts, part))) return;
      restart(part + 1);
      setPlaying(true);
    },
  });
  const speaking = playing || q.playing;
  useKeepScreenOn(speaking);
  useEffect(() => {
    soundCtl.playing(player.current!, speaking);
  }, [speaking]);
  // something else started (a quote's Listen): the sitting pauses
  const elsewhere =
    !!mix.now && !(mix.now.source === "dive" && mix.now.label === label);
  useEffect(() => {
    if (!elsewhere) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- following the controller, an outside store
    setPlaying(false);
    holdQuestions();
  }, [elsewhere]);

  function start() {
    // an iPhone plays only an element first played inside a tap: open the
    // narrator's here, before the part's own play() in an effect
    openVoice();
    const now = soundCtl.getSound().now;
    if (now?.playing && now.source !== "dive") soundCtl.toggle();
    soundCtl.claim(player.current!);
    // at a quiz: the held line goes on, or the next question is read
    if (resumeQuestions() || askNext(quizAt(parts, part))) return;
    // ended: from the top
    if (part >= parts.length) restart(0);
    // a wait: Play goes on from the part after it
    else if (parts[part]?.kind === "pause" && parts[part].wait) {
      intoRef.current = 0;
      setInto(0);
      setPart(part + 1);
    }
    setPlaying(true);
  }
  useEffect(() => {
    startNow.current = start;
  });
  function restart(k: number) {
    stopQuestions();
    intoRef.current = 0;
    setInto(0);
    setPart(k);
    setTake((n) => n + 1);
  }

  // play the part where the player is
  useEffect(() => {
    if (!playing) return;
    const p = parts[part];
    if (!p) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the sitting has ended
      setPlaying(false);
      return;
    }
    let ended = false;
    const onEnd = () => {
      if (ended) return;
      ended = true;
      intoRef.current = 0;
      setInto(0);
      setPart((n) => n + 1);
    };
    if (p.kind === "pause" && p.wait) {
      const quiz = quizAt(parts, part);
      // every question already right: straight on
      if (canAsk(quiz) && !askNext(quiz)) return onEnd();
      setPlaying(false);
      return;
    }
    const from = intoRef.current;
    if (p.kind === "pause") {
      const t = window.setTimeout(onEnd, Math.max(0, p.ms - from));
      return () => window.clearTimeout(t);
    }
    const el = voice();
    const src = new URL(mediaUrl(p.src), location.href).href;
    const at = ((p.kind === "verses" ? p.start : 0) + from) / 1000;
    const stopAt = p.kind === "verses" ? p.end / 1000 : Infinity;
    if (el.src !== src) el.src = src;
    el.volume = levelOf(p);
    let gone = false;
    let offMeta = () => {};
    const begin = async () => {
      try {
        // a file that failed loads again on the next Play
        if (el.error) el.load();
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
        await el.play();
      } catch (e) {
        if (gone) return;
        // the browser wants a tap, or the file will not play: hold here
        console.warn("dive narrator held on a part:", (e as Error)?.name);
        setPlaying(false);
      }
    };
    void begin();
    const tick = () => {
      if (ended) return;
      const t = el.currentTime * 1000 - (p.kind === "verses" ? p.start : 0);
      intoRef.current = Math.max(0, t);
      setInto(intoRef.current);
      if (el.currentTime >= stopAt) {
        el.pause();
        onEnd();
      }
    };
    // a narrator clip that will not load is passed over; a reading is held
    const skip = () => (p.kind === "verses" ? setPlaying(false) : onEnd());
    el.addEventListener("timeupdate", tick);
    el.addEventListener("ended", onEnd);
    el.addEventListener("error", skip);
    return () => {
      gone = true;
      offMeta();
      el.removeEventListener("timeupdate", tick);
      el.removeEventListener("ended", onEnd);
      el.removeEventListener("error", skip);
      el.pause();
    };
    // a part plays once per take; the level follows below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, part, take]);
  useEffect(() => {
    voice().volume = partLevel;
  }, [partLevel]);

  // what is being read stays in view: the page's block, or the block a
  // caption leads into
  const now = parts[part];
  const atQuestion = q.on || q.lines.length > 0;
  const heard = playing || into > 0 || atQuestion;
  useEffect(() => {
    // Follow along off: the reader reads where they like
    if (!following || !playing || !now || now.kind === "pause") return;
    const spot =
      now.kind === "clip" && now.caption ? now.near : (now.at ?? undefined);
    const el = blocksOf(spot)[0];
    if (el) keepInView(el, undefined, bar.current);
    // once per part
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, following, part, take]);

  // word by word, from the voice's own clock (the Path's word light)
  useEffect(() => {
    // the sitting ended: no word left lit
    if (!now) return unmark();
    if (!following || !heard || now.kind === "pause") return;
    if (now.kind === "clip" && now.caption) return lightWord(undefined);
    const el = voice();
    let map: ReturnType<typeof wordRanges> | null = null;
    let mapped = "";
    let shown: Range | undefined;
    let line = -1;
    let id = 0;
    const paint = () => {
      const ms = playing
        ? el.currentTime * 1000 - (now.kind === "verses" ? now.start : 0)
        : intoRef.current;
      const lit = litAt(now, ms);
      if (!lit) return;
      const key = `${lit.at}#${lit.verse ?? ""}`;
      if (key !== mapped) {
        mapped = key;
        map = wordRanges(now, lit, blocksOf(lit.at));
      }
      const range = lit.word === undefined ? undefined : map?.at(lit.word);
      if (range === shown) return;
      shown = range;
      lightWord(range);
      if (!range || !playing) return;
      const r = range.getBoundingClientRect();
      const top = Math.round(r.top + window.scrollY);
      if (Math.abs(top - line) <= r.height / 2) return;
      line = top;
      const host = range.startContainer.parentElement;
      if (host) keepInView(host, r, bar.current);
    };
    const frame = () => {
      id = requestAnimationFrame(frame);
      paint();
    };
    id = requestAnimationFrame(playing ? frame : paint);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, following, heard, part, take]);
  useEffect(() => {
    if (!following) unmark();
  }, [following]);

  // the narrator's own words in the caption band, a picture full screen
  const clip = now?.kind === "clip" && now.caption ? now : null;
  const caption: Caption | null =
    q.caption ??
    (clip
      ? { id: `${part}|${take}`, text: clip.text, words: clip.words }
      : null);
  const pictureOn =
    !!clip?.picture && following && closed !== `${part}|${take}` && heard;
  const captionClock = () =>
    q.lines.length
      ? q.clock()
      : playing
        ? voice().currentTime * 1000
        : intoRef.current;

  // Back and On go by the parts that speak
  const said = (k: number) => !!parts[k] && parts[k].kind !== "pause";
  function back() {
    // at a quiz: its question is read again
    if (atQuestion) {
      quietQuestions();
      return start();
    }
    let k = part - 1;
    while (k >= 0 && !said(k)) k--;
    restart(into > 2000 && said(part) ? part : Math.max(0, k));
  }
  function on() {
    let k = part + 1;
    while (k < parts.length && !said(k)) k++;
    restart(Math.min(k, parts.length));
    // past the quiz being read, the essay goes on
    if (q.playing) setPlaying(true);
  }

  const lengths = parts.map(length);
  const total = lengths.reduce((a, b) => a + b, 0);
  const before = lengths.slice(0, part).reduce((a, b) => a + b, 0);
  const done = total ? Math.min(1, (before + into) / total) : 0;

  return (
    <>
      <NarratedPicture
        src={pictureOn ? (clip?.picture ?? null) : null}
        caption={captions ? caption : null}
        shown={pictureOn}
        playing={playing}
        moved={take}
        clock={captionClock}
        onPlay={start}
        onPause={() => setPlaying(false)}
        onClose={() => {
          setClosed(`${part}|${take}`);
          on();
        }}
      />
      <ListeningResting />
      {/* Read's floating pill: the play ring between back and on */}
      <div
        ref={bar}
        role="region"
        aria-label="Sitting read aloud"
        data-listen
        className="dive-player pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-3"
      >
        {/* the narrator's own words rise out of the pill's top edge, as on a
            Path stop they rise out of its foot bar */}
        <NarrationCaption
          tucked
          caption={caption}
          shown={captions && !!caption && !pictureOn && heard}
          playing={speaking}
          moved={take + q.take}
          clock={captionClock}
        />
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-rule bg-surface-raised px-1.5 py-1 font-ui shadow-raised">
          <PlayRing
            playing={speaking}
            done={done}
            onPlay={start}
            onPause={player.current.pause}
            onPrev={back}
            onNext={on}
            prevLabel="Back a part"
            nextLabel="On a part"
            where="Where in this sitting"
            time={`${clock(before + into)} of ${clock(total)}`}
            big
          />
          {/* before the first Play, what the ring plays */}
          {!heard && (
            <span className="pr-1 type-ui-label text-ink">
              Listen to this sitting
            </span>
          )}
          {/* the one sound menu, with Pause all (no beds under a dive) */}
          <SoundMix
            id="dive-sound"
            heading="Under the sitting"
            end
            clear=".narr-band[data-shown] .atlas-cinema-line"
            mix={mix.mix}
            onLevel={soundCtl.setLevel}
            music={false}
            sound={false}
            playing={heard}
            follow
          />
        </div>
      </div>
    </>
  );
}
