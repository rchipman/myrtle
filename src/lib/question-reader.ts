"use client";
/**
 * A question read aloud (questions-read-aloud, mock A): the question and its
 * choices, then, once the reader picks, a nudge or the warm words and the
 * why. One reader for all three places a question is asked: an idea's deck
 * (its own player in the foot bar), a Path stop's checks and Review (the
 * stop's player) and a dive's sitting (the dive's).
 *
 * The question card tells the reader what it shows and what was picked
 * (useAskable); the place's player starts, holds and stops it
 * (useQuestionReader). It speaks only once the reader has pressed Play
 * (`on`), waits for a pick after the choices and after a nudge, and never
 * turns the page. It plays on the narrator's one audio element.
 */
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { voice } from "@/components/path/narrator-voice";
import { keepInView, lightWord, wordRanges } from "@/lib/follow-words";
import { mediaUrl } from "@/lib/media";
import { blockStarts, litAt } from "@/lib/path-follow";
import { getPrefs, useFollowAlong, useReadQuestions } from "@/lib/prefs";
import type { Clip, QuestionVoices } from "@/lib/question-voices";
import { getSound } from "@/lib/sound/controller";

/** One line said: where its words stand on the page, or a caption. */
export type QuestionLine = {
  clip: Clip;
  /** The blocks its words are lit in; none for a caption. */
  blocks?: () => HTMLElement[];
};

type Askable = {
  el: HTMLElement;
  solved: boolean;
  /** Read or picked already: it is not read again on its own. */
  begun: boolean;
  ask: () => QuestionLine[];
  why: () => QuestionLine[];
};

type State = {
  /** The reader pressed Play and has not paused: a pick is answered aloud. */
  on: boolean;
  playing: boolean;
  lines: QuestionLine[];
  at: number;
  /** Goes up with every line begun. */
  take: number;
};

const IDLE: State = { on: false, playing: false, lines: [], at: 0, take: 0 };
let state = IDLE;
const subs = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  for (const f of subs) f();
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

/** Whether it may speak without a press of Play: on, the switch on, and no
 * Pause all (which stops what plays, not a reader waiting for a pick). */
const mayAnswer = () =>
  state.on && getPrefs().readQuestions && !getSound().held;

const asked = new Set<Askable>();
/** Whose lines these are, so a card that goes takes its words with it. */
let speaker: Askable | null = null;
/** How far into a held line, in ms. */
let into = 0;
let level = 1;
let halt = () => {};
/** After the lines end: set by who said them. */
let after: (() => void) | undefined;
/** After a right answer's why: the dive goes on to its next question. */
let onSettled: (() => void) | undefined;

/** Plays the line the reader is on, from `into`. */
function play() {
  halt();
  const line = state.lines[state.at];
  if (!line) return;
  const el = voice();
  const src = new URL(mediaUrl(line.clip.src), location.href).href;
  if (el.src !== src) el.src = src;
  else if (el.error) el.load();
  el.volume = level;
  const from = into;
  let gone = false;
  const end = () => {
    if (gone) return;
    stop();
    into = 0;
    if (state.at + 1 < state.lines.length) {
      set({ at: state.at + 1, take: state.take + 1 });
      play();
      return;
    }
    set({ playing: false, lines: [], at: 0 });
    const then = after;
    after = undefined;
    then?.();
  };
  const stop = () => {
    gone = true;
    el.removeEventListener("ended", end);
    el.removeEventListener("error", end);
    el.pause();
    halt = () => {};
  };
  halt = stop;
  el.addEventListener("ended", end);
  // a clip that will not load is passed over
  el.addEventListener("error", end);
  if (Math.abs(el.currentTime * 1000 - from) > 50) el.currentTime = from / 1000;
  void el.play().catch((e: Error) => {
    // the browser wants a tap: hold here, and Play goes on from it
    if (!gone && e.name !== "AbortError") holdQuestions();
  });
}

function say(from: Askable, lines: QuestionLine[], then?: () => void) {
  halt();
  into = 0;
  from.begun = true;
  speaker = from;
  after = then;
  set({ playing: lines.length > 0, lines, at: 0, take: state.take + 1 });
  if (lines.length) play();
}

/** Stops the line being said and drops the rest; a pick is still answered. */
export function quietQuestions() {
  halt();
  into = 0;
  after = undefined;
  speaker = null;
  if (state.playing || state.lines.length)
    set({ playing: false, lines: [], at: 0 });
}

/** Pause: the line keeps its place for Play, and picks go unanswered. */
export function holdQuestions() {
  if (state.playing) into = voice().currentTime * 1000;
  halt();
  if (state.on || state.playing) set({ on: false, playing: false });
}

/** The end of it: nothing said, nothing kept. */
export function stopQuestions() {
  quietQuestions();
  if (state.on) set({ on: false });
}

/** Play goes on with a held line; false where none is held. */
export function resumeQuestions() {
  if (state.playing || !state.lines.length) return false;
  set({ on: true, playing: true });
  play();
  return true;
}

/** The voiced questions showing under `root`, in the page's order. */
function under(root: HTMLElement | null | undefined) {
  if (!root || !getPrefs().readQuestions) return [];
  return [...asked]
    .filter((a) => root.contains(a.el))
    .sort((a, b) =>
      a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING
        ? -1
        : 1,
    );
}

/** Whether a question that can be read shows under `root`. */
export const canAsk = (root: HTMLElement | null | undefined) =>
  under(root).length > 0;

/** Reads the first unanswered question under `root`; false where none is. */
export function askNext(root: HTMLElement | null | undefined) {
  const q = under(root).find((a) => !a.solved);
  if (!q) return false;
  set({ on: true });
  say(q, q.ask());
  return true;
}

/** Play on the one question showing: read again, or its why once answered. */
export function askHere(root: HTMLElement | null | undefined) {
  if (askNext(root)) return true;
  const q = under(root)[0];
  if (!q) return false;
  set({ on: true });
  say(q, q.why());
  return true;
}

/** The answer row being read, marked for .lit-row (globals.css), or none. */
function lightRow(row?: Element | null) {
  for (const el of document.querySelectorAll(".lit-row[data-reading]"))
    if (el !== row) el.removeAttribute("data-reading");
  row?.setAttribute("data-reading", "");
}

export function useQuestionState() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => IDLE,
  );
}

/** The voices of the page's questions, given once around them. */
export const QuestionVoicesContext = createContext<QuestionVoices | null>(null);

const whyOf = (el: HTMLElement) => [
  ...el.querySelectorAll<HTMLElement>("[data-why]"),
];

/**
 * A question card, told to the reader. `current` is given where one question
 * shows at a time (a deck's, a stop's): with the reader on, it is read as it
 * comes up. Left out, the cards stand on one page and the player goes
 * through them (a dive's). Returns `picked`, called as the reader picks.
 */
export function useAskable(
  root: RefObject<HTMLElement | null>,
  q: {
    /** `<quiz>/<question>` */
    id: string;
    solved: boolean;
    current?: boolean;
    /** "1-of-3": the count that leads the question in, as a caption. */
    count?: string;
  },
) {
  const voices = useContext(QuestionVoicesContext);
  const { id, solved, current, count } = q;
  const me = useRef<Askable | null>(null);
  useEffect(() => {
    const el = root.current;
    const clips = voices?.asked[id];
    if (!el || !clips || current === false) return;
    const lead = count ? voices.counts[count] : undefined;
    const card: Askable = {
      el,
      solved: false,
      begun: false,
      ask: () => [
        ...(lead ? [{ clip: lead }] : []),
        {
          clip: clips.ask,
          blocks: () => [
            ...el.querySelectorAll<HTMLElement>("[data-prompt], [data-choice]"),
          ],
        },
      ],
      why: () => [{ clip: clips.why, blocks: () => whyOf(el) }],
    };
    me.current = card;
    asked.add(card);
    // the next question came up while the reader listens
    const t =
      current === undefined
        ? 0
        : window.setTimeout(() => {
            if (mayAnswer() && !card.begun && !card.solved)
              say(card, card.ask());
          }, 400);
    return () => {
      window.clearTimeout(t);
      asked.delete(card);
      me.current = null;
      if (speaker === card) quietQuestions();
    };
  }, [root, voices, id, current, count]);
  useEffect(() => {
    if (me.current) me.current.solved = solved;
  }, [solved, current, voices, id]);

  return function picked(right: boolean, line: number) {
    const card = me.current;
    const clips = voices?.asked[id];
    if (!card || !clips) return;
    card.solved = right;
    card.begun = true;
    // the reading stops as a choice is picked, whichever it is
    if (!mayAnswer()) {
      if (speaker === card) quietQuestions();
      return;
    }
    const said = () => [
      ...card.el.querySelectorAll<HTMLElement>("[data-said-line]"),
    ];
    const first = (right ? voices.right : voices.nudges)[line];
    say(
      card,
      [
        ...(first ? [{ clip: first, blocks: said }] : []),
        ...(right ? card.why() : []),
      ],
      right ? () => onSettled?.() : undefined,
    );
  };
}

/**
 * The player's side: the lines said, lit word by word and kept in view, at
 * the player's level. The page left, all of it stops.
 */
export function useQuestionReader({
  volume,
  bar,
  settled,
}: {
  volume: number;
  /** A floating player the lines keep clear of. */
  bar?: RefObject<HTMLElement | null>;
  /** After a right answer's why. */
  settled?: () => void;
}) {
  const s = useQuestionState();
  const following = useFollowAlong();
  // the switch turned off: what is being said stops, and nothing is kept
  const wanted = useReadQuestions();
  useEffect(() => {
    if (!wanted) stopQuestions();
  }, [wanted]);
  const line = s.lines[s.at];
  useEffect(() => {
    level = Math.min(1, volume);
    if (s.playing) voice().volume = level;
  }, [volume, s.playing]);
  useEffect(() => {
    onSettled = settled;
    return () => {
      onSettled = undefined;
    };
  });
  useEffect(() => () => stopQuestions(), []);

  useEffect(() => {
    if (!line || !following) return;
    if (!line.blocks) {
      lightWord(undefined);
      return;
    }
    const part = {
      kind: "clip" as const,
      at: "quiz" as never,
      ...line.clip,
    };
    let map: ReturnType<typeof wordRanges> | undefined;
    let rows: Array<{ from: number; row: Element | null }> = [];
    let shown: Range | undefined;
    let top = NaN;
    let id = 0;
    const paint = () => {
      // (the line's block may still be coming in: a nudge just shown)
      if (!map) {
        const blocks = line.blocks!();
        if (!blocks.length) return;
        map = wordRanges(part, { at: part.at }, blocks);
        const { text, words = [] } = line.clip;
        rows = blockStarts(text, words, map.blockOf ?? [], blocks.length)
          .map((from, i) => ({
            from: from ?? Infinity,
            // the question's own block has no row: nothing is lit for it
            row: blocks[i].hasAttribute("data-choice")
              ? blocks[i].closest(".lit-row")
              : null,
          }))
          .filter((r) => r.from < Infinity);
      }
      const t = s.playing ? voice().currentTime * 1000 : into;
      // the whole answer, while it is read and not while it is held
      if (s.playing) lightRow(rows.findLast((r) => r.from <= t)?.row);
      const word = litAt(part, t)?.word;
      const range = word === undefined ? undefined : map.at(word);
      if (range === shown) return;
      shown = range;
      lightWord(range);
      if (!range || !s.playing) return;
      const r = range.getBoundingClientRect();
      const y = Math.round(r.top + window.scrollY);
      if (Math.abs(y - top) <= r.height / 2) return;
      top = y;
      const host = range.startContainer.parentElement;
      if (host) keepInView(host, r, bar?.current);
    };
    const frame = () => {
      id = requestAnimationFrame(frame);
      paint();
    };
    id = requestAnimationFrame(s.playing ? frame : paint);
    return () => {
      cancelAnimationFrame(id);
      lightWord(undefined);
      lightRow();
    };
  }, [line, s.playing, s.take, following, bar]);

  // how far through what is being said, for the player's ring
  const [ms, setMs] = useState(0);
  const at = () => (s.playing ? voice().currentTime * 1000 : into);
  useEffect(() => {
    const read = () => setMs(state.playing ? voice().currentTime * 1000 : into);
    const id = window.setTimeout(read, 0);
    const every = s.playing ? window.setInterval(read, 250) : 0;
    return () => {
      window.clearTimeout(id);
      window.clearInterval(every);
    };
  }, [s.playing, s.take]);
  const sum = (lines: QuestionLine[]) =>
    lines.reduce((t, l) => t + l.clip.ms, 0);

  return {
    ...s,
    line,
    /** In ms, through the lines being said and in all. */
    through: s.lines.length ? sum(s.lines.slice(0, s.at)) + ms : 0,
    total: sum(s.lines),
    /** The narrator's own words over the page ("Question 1 of 3."). */
    caption:
      line && !line.blocks
        ? {
            id: `question|${s.take}`,
            text: line.clip.text,
            words: line.clip.words,
          }
        : null,
    clock: at,
  };
}
