"use client";
/**
 * The narrator's caption on a Path stop read aloud (narration-captions, Rob's
 * pick: mock A). What the narrator says that the slide doesn't show (the
 * welcome, the arc's opening, the picture, each lead-in…) is laid over the
 * foot of the slide in the Atlas watch mode's own letterbox: the dark band
 * rising in, the parchment line, the word being said swelling while the rest
 * rest lighter (.atlas-cinema-*, globals.css), with the reader's word wash
 * under it. Three lines at most: a long clip scrolls up inside the line so
 * the lit word stays in view. Paused, it stays with its word lit; when the
 * slide's own text takes over, or the stop stops, it sinks away.
 *
 * The voice is the clock: the lit word is read from `clock()` on each frame
 * and set on its span, so React renders the caption once per clip.
 */
import { useEffect, useRef } from "react";
import type { Timed } from "@/lib/content/stop-narration";
import { curl } from "@/lib/curly";
import { wordAt } from "@/lib/path-follow";

export type Caption = {
  /** Which clip, so a new one starts at its top. */
  id: string;
  text: string;
  words?: Timed[];
};

export function NarrationCaption({
  caption,
  shown,
  playing,
  clock,
  moved,
  tucked = false,
}: {
  /** On a stop's footer: the band comes out of the footer's top edge and
   * sinks back into it, clipped there, never drawn over it
   * (narration-caption-from-footer). */
  tucked?: boolean;
  /** Changes when the player is moved by hand (Back, On, a restart), so a
   * paused caption reads its clock again. */
  moved?: number;
  /** The clip being said, or the last one while the band sinks. */
  caption: Caption | null;
  shown: boolean;
  playing: boolean;
  /** How far into the clip the voice is, in ms (paused, the player's own
   * place in the part: a Back or On while paused hasn't moved the voice). */
  clock: () => number;
}) {
  const lines = useRef<HTMLParagraphElement>(null);
  const words = caption?.words;
  const id = caption?.id;

  // the word being said, lit from the voice's own clock; paused, it stays
  // (hidden, it holds its last look and reads nothing)
  useEffect(() => {
    const box = lines.current;
    if (!box || !words?.length || !shown) return;
    const spans = [...box.querySelectorAll<HTMLElement>("[data-w]")];
    // the word an earlier run lit, so only one is ever lit
    let lit = spans.findIndex((s) => s.hasAttribute("data-now"));
    let raf = 0;
    const show = () => {
      const at = wordAt(words, clock());
      if (at === lit) return;
      spans[lit]?.removeAttribute("data-now");
      spans[lit]?.classList.remove("read-lit-read-word");
      lit = at;
      const span = spans[at];
      if (!span) return;
      span.setAttribute("data-now", "");
      span.classList.add("read-lit-read-word");
      // its line kept in view: the line before it on top, once it gets past
      // the second (a word's top is its line's)
      const line = span.offsetHeight;
      const top = Math.max(0, span.offsetTop - line);
      if (Math.abs(box.scrollTop - top) >= line / 2) {
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        box.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
      }
      box.toggleAttribute("data-scrolled", top > 0);
    };
    show();
    if (!playing) return;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      show();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // the clock is read on each frame, not a reason to start again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, words, playing, shown, moved]);

  if (!caption) return null;
  const band = (
    <div
      role="region"
      aria-label="The narrator"
      className="narr-band"
      data-shown={shown ? "" : undefined}
      aria-hidden={!shown}
    >
      <div className="atlas-cinema-bar atlas-cinema-foot narr-band-bar" />
      <div className="relative flex justify-center px-4 pb-3 md:px-10">
        <div className="atlas-cinema-line relative w-full max-w-3xl rounded-2xl px-5 py-3.5 md:px-7 md:py-4">
          <p
            key={caption.id}
            ref={lines}
            className="narr-band-lines font-reading text-lg leading-snug [word-spacing:0.08em] text-pretty md:text-read-1"
          >
            <span className="sr-only">The narrator: </span>
            <Words text={curl(caption.text)} words={words} />
          </p>
        </div>
      </div>
    </div>
  );
  return tucked ? <div className="narr-band-tuck">{band}</div> : band;
}

/** The clip's text, each timed word its own box (`.atlas-cinema-word`) so
 * the one said can swell without moving the rest; untimed, plain words. */
function Words({ text, words }: { text: string; words?: Timed[] }) {
  if (!words?.length)
    return (
      <>
        {[...text.matchAll(/\S+/g)].map((m) => (
          <span key={m.index}>
            <span className="atlas-cinema-word">{m[0]}</span>{" "}
          </span>
        ))}
      </>
    );
  // each timed word with the text up to the next one (its punctuation)
  return (
    <>
      {text.slice(0, words[0][0])}
      {words.map(([from], i) => {
        const to = words[i + 1]?.[0] ?? text.length;
        const piece = text.slice(from, to);
        const word = piece.trimEnd();
        return (
          <span key={from}>
            <span data-w={i} className="atlas-cinema-word">
              {word}
            </span>
            {piece.slice(word.length)}
          </span>
        );
      })}
    </>
  );
}
