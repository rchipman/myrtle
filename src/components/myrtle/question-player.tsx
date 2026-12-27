"use client";
/**
 * The player in an idea deck's foot bar, on its question pages only
 * (questions-read-aloud, mock A): the Path stop's play ring and sound menu.
 * Play reads the question and its choices; a pick is then answered aloud.
 * It waits for the reader after the choices and after a nudge, and never
 * turns the page. Kept mounted through the deck, so a page looked back at
 * does not end the listening.
 */
import { useEffect, useRef, type RefObject } from "react";
import { SoundMix } from "@/components/bible/sound-mix";
import { openVoice } from "@/components/path/narrator-voice";
import {
  askHere,
  holdQuestions,
  quietQuestions,
  resumeQuestions,
  useQuestionReader,
} from "@/lib/question-reader";
import type { Clip } from "@/lib/question-voices";
import * as soundCtl from "@/lib/sound/controller";
import { useKeepScreenOn } from "@/lib/use-keep-screen-on";
import { PlayRing } from "./play-ring";

const clock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function QuestionPlayer({
  root,
  ask,
  label,
}: {
  /** The page showing, which holds the question. */
  root: RefObject<HTMLElement | null>;
  /** The question showing, as voiced; none on the other pages. */
  ask?: Clip;
  /** What is playing, as a reader would name it. */
  label: string;
}) {
  const mix = soundCtl.useSound();
  const q = useQuestionReader({ volume: soundCtl.level("voice", mix) });
  useKeepScreenOn(q.playing);

  const startNow = useRef(() => {});
  const player = useRef<soundCtl.Player>(null);
  player.current ??= {
    source: "idea",
    label,
    play: () => startNow.current(),
    pause: holdQuestions,
  };
  useEffect(() => {
    const p = player.current!;
    return () => soundCtl.release(p);
  }, []);
  useEffect(() => {
    soundCtl.playing(player.current!, q.playing);
  }, [q.playing]);
  const elsewhere = !!mix.now && mix.now.source !== "idea";
  useEffect(() => {
    if (elsewhere) holdQuestions();
  }, [elsewhere]);

  function start() {
    // an iPhone plays only an element first played inside a tap
    openVoice();
    const now = soundCtl.getSound().now;
    if (now?.playing && now.source !== "idea") soundCtl.toggle();
    soundCtl.claim(player.current!);
    if (!resumeQuestions()) askHere(root.current);
  }
  useEffect(() => {
    startNow.current = start;
  });

  if (!ask) return null;
  const total = q.total || ask.ms;
  return (
    <span className="flex items-center gap-1 font-ui" data-listen>
      <span className="contents max-sm:[&>button]:hidden">
        <PlayRing
          playing={q.playing}
          done={Math.min(1, q.through / total)}
          onPlay={start}
          onPause={holdQuestions}
          onPrev={start0}
          onNext={quietQuestions}
          prevLabel="Read it again"
          nextLabel="Stop reading this"
          where="Where in the question"
          time={`${clock(q.through)} of ${clock(total)}`}
        />
      </span>
      <SoundMix
        id="idea-sound"
        heading="Under the question"
        end
        mix={mix.mix}
        onLevel={soundCtl.setLevel}
        music={false}
        sound={false}
        playing={q.on}
        follow
      />
    </span>
  );

  /** From the top of the question, or its why once answered. */
  function start0() {
    quietQuestions();
    start();
  }
}
