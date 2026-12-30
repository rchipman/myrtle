"use client";

import { useContext, useEffect, useId, useRef, useState } from "react";
import { Headphones, Pause } from "lucide-react";
import {
  BedsHosted,
  useSoundBed,
  type Bed,
} from "@/components/bible/sound-bed";
import * as soundCtl from "@/lib/sound/controller";
import type { Translation } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { quoteCaption, type QuoteCaption } from "@/lib/quote-caption";
import { hasDivine, type SpeechSegment } from "@/lib/speech";
import { speechLegend, SpeechText, type VerseNumber } from "./speech-text";
import { VerseLink, VerseRule } from "./verse-rule";
import { TranslationSwitch, useTranslation } from "./translation-switch";
import { TextNoteMark } from "./text-note";
import { mediaUrl, onMediaHost } from "@/lib/media";
import { levelReading, readingAudio } from "@/lib/sound/reader-level";

export type QuoteView = {
  ref: string;
  translation: Translation;
  text: string;
  /** Words of God and of Jesus, from quoteSegments (server-side). */
  segments?: SpeechSegment[];
  /** The verses read aloud, where the book is narrated (quoteListen, server-side). */
  listen?: Listen;
  /** A "Did you know?" note on a debated passage (textNoteFor, server-side). */
  note?: string;
  /** Where each verse starts, to number a passage of several. */
  numbers?: VerseNumber[];
  /** Section headings, by where in the text each begins (Where to read). */
  headings?: Heading[];
  /**
   * The same verses in the other translation (quoteAlternate, server-side),
   * shown instead when the reader has chosen it in the My Journey menu.
   */
  alt?: {
    translation: Translation;
    text: string;
    segments?: SpeechSegment[];
    listen?: Listen;
    note?: string;
    numbers?: VerseNumber[];
    headings?: Heading[];
  };
};

/** A section heading standing before the text from `at` on. */
export type Heading = { at: number; text: string };

/** The words, runs and numbers between two offsets of a passage. */
function slice(v: QuoteView["alt"] & object, from: number, to: number) {
  let at = 0;
  const segments = v.segments?.flatMap((s) => {
    const a = Math.max(from, at);
    const b = Math.min(to, at + s.text.length);
    const part = a < b ? [{ ...s, text: s.text.slice(a - at, b - at) }] : [];
    at += s.text.length;
    return part;
  });
  return {
    text: v.text.slice(from, to),
    segments,
    numbers: v.numbers
      ?.filter((m) => m.at >= from && m.at < to)
      .map((m) => ({ ...m, at: m.at - from })),
  };
}

/** The passage as paragraphs, a heading starting each section it names. */
function Words({ v }: { v: NonNullable<QuoteView["alt"]> }) {
  const marks = [...(v.headings ?? [])].sort((a, b) => a.at - b.at);
  if (!marks.length)
    return (
      <p>
        <SpeechText text={v.text} segments={v.segments} numbers={v.numbers} />
      </p>
    );
  const cuts = [0, ...marks.map((m) => m.at).filter((a) => a > 0)];
  return (
    <>
      {cuts.map((from, i) => {
        const to = cuts[i + 1] ?? v.text.length;
        const head = marks.find((m) => m.at === from);
        const part = slice(v, from, to);
        return (
          <div key={from}>
            {head?.text && (
              <h4 className="pt-2 pb-1 type-passage-heading text-ink-muted not-italic">
                {head.text}
              </h4>
            )}
            <p>
              <SpeechText {...part} />
            </p>
          </div>
        );
      })}
    </>
  );
}

/** The shape of quoteListen (src/lib/content/quote-listen.ts). */
export type Listen = {
  src: string;
  narrator: string;
  /** Raised to the narrator's level by this, in dB (narrators.ts). */
  gainDb?: number;
  start: number;
  end: number;
  verse: number;
  beds: Bed[];
};

const CREDIT: Record<Translation, string> = {
  BSB: "Berean Standard Bible",
  KJV: "King James Version",
};

/**
 * Scripture quote, verbatim, with its reference and translation. Set in the scripture
 * face (EB Garamond unless the reader chose "follow my reading face") at the reading size.
 * A quote of whole verses carries the other translation too and shows the one the
 * reader chose site-wide (`.tr-pair`; src/lib/translation.ts), with its own small
 * switch to compare the two here (Rob, 2026-12-06); an excerpt stays as cut.
 */
export function QuoteBlock({
  quote,
  alternate,
  bare = false,
  framed = false,
  open = false,
  caption,
  named = false,
  className,
}: {
  quote: QuoteView;
  /** Older form of `quote.alt`. */
  alternate?: QuoteView;
  /** No closing rule: whatever holds it draws that line (a Disclosure). */
  open?: boolean;
  /**
   * No rule, book mark or reference: the words and their controls alone, for
   * a page that frames and names each passage itself, like the echoes page
   * (Rob, 2026-12-13: "a borderless version of the quote component"). The
   * key to the coloured words and the BSB/KJV switch are left to the page, set
   * once for every passage (speechLegend, SiteTranslationSwitch).
   */
  bare?: boolean;
  /**
   * No rules or book mark, its reference and controls kept: one passage of a
   * set whose holder draws the one frame (the four Gospel accounts).
   */
  framed?: boolean;
  /**
   * Where the reference, Listen and the translation go. Left out, the quote
   * decides (quoteCaption); set by hand only for one of a set whose holder
   * lays the passages out itself (the four Gospel accounts).
   */
  caption?: QuoteCaption;
  /**
   * The holder names the passage right over this block (a reading's slide,
   * an open "Read the full passage"), so a row above the words doesn't say
   * the reference again.
   */
  named?: boolean;
  className?: string;
}) {
  const alt = quote.alt ?? alternate;
  const passage = (
    <Passage
      quote={alt ? { ...quote, alt } : quote}
      bare={bare}
      caption={caption ?? quoteCaption([quote])}
      named={named}
    />
  );
  if (bare || framed) return <figure className={className}>{passage}</figure>;
  return (
    <figure
      className={cn(
        "relative pt-6 pl-6",
        open ? "pb-0" : "border-b border-rule pb-4",
        className,
      )}
    >
      <VerseRule />
      {passage}
    </figure>
  );
}

/**
 * Several passages read one after another (Rob, 2026-12-08: "when multiple
 * verses are stacked we should do something different"): one figure under
 * one open-book rule, each passage with its own reference and switch, parted
 * by a short gilt mark rather than a full rule and a second book.
 */
export function QuoteStack({
  quotes,
  open = false,
  plain = false,
  className,
  said,
}: {
  quotes: QuoteView[];
  /** Each passage's follow-along target on a Path stop read aloud
   * (data-said, stop-narrator.tsx), in the order of `quotes`. */
  said?: string[];
  /** No closing rule: whatever holds it draws that line (a Disclosure). */
  open?: boolean;
  /**
   * No rule above or below, no book mark and no indent: for a section whose
   * own line already makes the break (Rob, 2026-12-28: "the verses dont need
   * a top or bottom border"). The mark between two passages stays.
   */
  plain?: boolean;
  className?: string;
}) {
  if (quotes.length === 1) {
    const one = (
      <QuoteBlock
        quote={quotes[0]}
        open={open}
        framed={plain}
        className={className}
      />
    );
    // marked for the follow-along like each passage of a stack
    return said?.[0] ? (
      <div className="now-verse" data-said={said[0]}>
        {one}
      </div>
    ) : (
      one
    );
  }
  return (
    <figure
      className={cn(
        !plain && "relative pt-6 pl-6",
        !plain && (open ? "pb-0" : "border-b border-rule pb-4"),
        className,
      )}
    >
      {!plain && <VerseRule />}
      {quotes.map((q, i) => (
        <div key={q.ref + i} className="handout:break-inside-avoid">
          {i > 0 && <QuoteDivider />}
          <div className={said ? "now-verse" : undefined} data-said={said?.[i]}>
            <Passage quote={q} caption={quoteCaption(quotes)} />
          </div>
        </div>
      ))}
    </figure>
  );
}

/** The short gilt mark between passages read one after another. */
export function QuoteDivider({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "my-(--space-4) flex items-center gap-2 text-gilt handout:my-[6pt] handout:[print-color-adjust:exact]",
        className,
      )}
    >
      <span className="h-px w-6 bg-rule-strong" />
      <span className="size-1.5 rotate-45 rounded-[1px] bg-gilt" />
      <span className="h-px w-6 bg-rule-strong" />
    </span>
  );
}

/**
 * One passage: its words, in the chosen translation, and its caption. Placed
 * above, the row over the words has what a reader wants before reading (the
 * reference, Listen, the translation) and the one under them what comes
 * after (Go to Genesis, the note, the key to the gold); below, one row under
 * the words has it all.
 */
function Passage({
  quote,
  bare = false,
  caption,
  named = false,
}: {
  quote: QuoteView;
  bare?: boolean;
  caption: QuoteCaption;
  named?: boolean;
}) {
  const alt = quote.alt;
  const versions = alt ? [quote, alt] : [quote];
  const global = useTranslation();
  // This quote's own choice, once the reader flips it; until then the site's.
  const [pick, setPick] = useState<Translation | null>(null);
  const shown = alt ? (pick ?? global) : quote.translation;
  const current = versions.find((v) => v.translation === shown);
  const listen = current?.listen;
  const noteId = `note-${useId().replace(/:/g, "")}`;
  const above = caption === "above" && !bare;

  const cite = !bare && !(above && named) && (
    <cite
      className={cn(
        "font-semibold tracking-wide text-ink not-italic",
        above && "mr-1.5",
      )}
    >
      {quote.ref}
    </cite>
  );
  // With a switch, the switch names the translation.
  const version = !alt && (
    <span data-tip={CREDIT[quote.translation]}>{quote.translation}</span>
  );
  const note = current?.note && (
    <TextNoteMark
      key={shown}
      id={noteId}
      text={current.note}
      className="leading-none"
    />
  );
  const link = !bare && <VerseLink reference={quote.ref} />;
  const hear = listen && (
    <ListenButton
      key={shown}
      listen={listen}
      label={quote.ref}
      // its icon, not its padding, lines up with the words' left edge
      className={above ? "-ml-1.5" : undefined}
    />
  );
  const flip = alt && !bare && (
    <TranslationSwitch
      small
      label={`Translation for ${quote.ref}`}
      value={pick ?? global}
      onChange={setPick}
      className="ml-auto"
    />
  );
  const legend =
    !bare &&
    hasDivine(current?.segments) &&
    speechLegend((current?.segments ?? []).map((s) => s.who));

  return (
    <div
      className={cn(alt && "tr-pair")}
      data-pick={alt ? (pick ?? undefined) : undefined}
      data-caption={bare ? undefined : caption}
    >
      {above && (
        // where the column is narrow Listen is its headphones alone, so the
        // row holds one line; the longest names still wrap, the two controls
        // together, Listen left and the switch right
        <div className="@container mb-2">
          <div className={CAPTION}>
            {cite}
            <span className="flex flex-auto items-center gap-x-3">
              {version}
              {hear}
              {flip}
            </span>
          </div>
        </div>
      )}
      {versions.map((v) => (
        <blockquote
          key={v.translation}
          lang="en"
          data-tr={alt ? v.translation : undefined}
          className="read-scripture text-read-0 leading-read text-ink italic handout:text-[11pt] handout:leading-[1.38]"
        >
          <Words v={v} />
        </blockquote>
      ))}
      {/* on paper the reference and the translation it is in, no controls */}
      {!bare && (
        <p className="hidden font-ui text-[7.5pt] font-semibold handout:mt-[2pt] handout:block">
          {quote.ref}, {shown}
        </p>
      )}
      {above ? (
        <div className={cn(CAPTION, "mt-2 empty:hidden")}>
          {link}
          {note}
          {legend && <span>{legend}</span>}
        </div>
      ) : (
        <div className={cn(CAPTION, "mt-2")}>
          {cite}
          {version}
          {note}
          {link}
          {hear}
          {flip}
          {legend && <span className="basis-full">{legend}</span>}
        </div>
      )}
    </div>
  );
}

/** A caption row: small, quiet, and off the printed handout. */
const CAPTION =
  "flex flex-wrap items-center gap-x-3 gap-y-1 font-ui text-xs text-ink-muted handout:hidden";

/** The one quote being heard, so starting another stops it. */
let stopCurrent: (() => void) | null = null;

/**
 * Hear the quoted verses in the narrator's voice, with the reader's own
 * mix from the reading player: the narration's level, and the music and
 * scene sounds of that stretch of the chapter (Rob, 2026-12-09).
 */
export function ListenButton({
  listen,
  label,
  compact = false,
  className,
}: {
  listen: Listen;
  label: string;
  /** The headphones alone, sized to the text around it (the card's foot). */
  compact?: boolean;
  className?: string;
}) {
  const el = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  // the shared levels, followed while it plays (a mute or a slider moved elsewhere)
  const sounds = soundCtl.useSound();
  // on a Path stop whose beds are on, the voice alone (path-sound-under-deck)
  const hosted = useContext(BedsHosted);
  const layer = (kind: "music" | "sound") => ({
    kind,
    beds: listen.beds,
    verse: listen.verse,
    playing: playing && !hosted,
    level: sounds.mix[kind],
  });
  const music = useSoundBed(layer("music"));
  const sound = useSoundBed(layer("sound"));

  // the narrator turned all the way down would leave nothing to hear
  const voice = sounds.muted ? 0 : sounds.mix.voice > 0 ? sounds.mix.voice : 1;
  useEffect(() => {
    if (el.current) levelReading(el.current, listen.gainDb, voice);
  }, [voice, listen.gainDb]);

  // what plays is the controller's, so the widget can pause a quote
  const ctl = useRef<soundCtl.Player | null>(null);
  function stop() {
    el.current?.pause();
    setPlaying(false);
    if (stopCurrent === stop) stopCurrent = null;
    if (ctl.current) soundCtl.release(ctl.current);
    ctl.current = null;
  }

  function play() {
    stopCurrent?.();
    // an iPhone opens audio only inside the tap
    music.prime();
    sound.prime();
    const file = new URL(mediaUrl(listen.src), location.href).href;
    // at the narrator's level, raised where its host sends CORS
    // (reader-level.ts)
    const a = (el.current = readingAudio(el.current, file));
    a.preload = "auto";
    levelReading(a, listen.gainDb, voice);
    const from = listen.start / 1000;
    const to = listen.end / 1000;
    a.ontimeupdate = () => {
      if (a.currentTime >= to) stop();
    };
    a.onended = stop;
    // a clip that fails lets go of the sound, the way an ended one does
    a.onerror = stop;
    const go = () => {
      a.currentTime = from;
      void a.play().catch(stop);
    };
    if (!a.src.startsWith(file)) {
      a.src = `${file}#t=${from},${to}`;
      a.addEventListener("loadedmetadata", go, { once: true });
      a.load();
    } else go();
    stopCurrent = stop;
    setPlaying(true);
    ctl.current = {
      source: "quote",
      label,
      play: () => play(),
      pause: () => stop(),
    };
    soundCtl.claim(ctl.current);
  }

  // leaving the page stops it
  useEffect(
    () => () => {
      el.current?.pause();
      if (ctl.current) soundCtl.release(ctl.current);
    },
    [],
  );

  return (
    <button
      type="button"
      onClick={() => (playing ? stop() : play())}
      aria-pressed={playing}
      aria-label={`${playing ? "Stop" : "Listen to"} ${label}`}
      data-tip={`Read by ${listen.narrator}`}
      // a reading from the media host rests with it (media-fail-soft)
      data-listen={onMediaHost(listen.src) ? "" : undefined}
      className={cn(
        "inline-flex items-center gap-1 rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        compact ? "p-[0.3em]" : "px-1.5 py-0.5",
        playing && compact && "text-ink",
        className,
      )}
    >
      {playing ? (
        <Pause aria-hidden className={compact ? "size-[1.25em]" : "size-3.5"} />
      ) : (
        <Headphones
          aria-hidden
          className={compact ? "size-[1.25em]" : "size-3.5"}
        />
      )}
      {!compact && (
        <span className="@max-[17.5rem]:hidden">
          {playing ? "Stop" : "Listen"}
        </span>
      )}
    </button>
  );
}
