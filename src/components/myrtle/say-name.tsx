"use client";
/**
 * How to say a name, and the name in the original language.
 *
 * `SayName`: the respelling ("AY-bruh-ham", stressed syllable in capitals)
 * and a speaker button. Where the narrator says the name (`say.heard`), it
 * plays that moment of Bob Souer's public-domain reading, streamed from
 * openbible.com like the read-along (or, for a name he never says cleanly,
 * a clip in the Whole Story voice from public/audio/names); otherwise the browser's own voice reads
 * it (Web Speech API), and the button only appears where the browser can
 * speak.
 *
 * `OriginalName`: the Hebrew, Aramaic or Greek, with its transliteration and
 * meaning. Hebrew and Aramaic run right to left.
 */
import { Volume2 } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { OriginalName as Original, Say } from "@/lib/content/schema";
import { cn } from "@/lib/cn";
import { mediaUrl } from "@/lib/media";

const canSpeak = () =>
  typeof window !== "undefined" && "speechSynthesis" in window;
const noop = () => () => {};

function speak(text: string) {
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();
  const voice =
    voices.find((v) => v.lang === "en-GB" && v.localService) ??
    voices.find((v) => v.lang.startsWith("en") && v.localService) ??
    voices.find((v) => v.lang.startsWith("en"));
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "en";
  u.rate = 0.8;
  synth.speak(u);
}

/** One player for every clip, so a second press stops the first. */
let player: HTMLAudioElement | undefined;
let stopAt: ReturnType<typeof setTimeout> | undefined;

function playClip(h: NonNullable<Say["heard"]>, fallback: () => void) {
  player ??= new Audio();
  const a = player;
  clearTimeout(stopAt);
  a.pause();
  const src = new URL(mediaUrl(h.src), location.href).href;
  if (a.src !== src) {
    a.preload = "auto";
    a.src = src;
  }
  const go = () => {
    a.currentTime = h.start / 1000;
    a.play().then(() => {
      stopAt = setTimeout(() => a.pause(), h.end - h.start);
    }, fallback);
  };
  if (a.readyState >= 1) go();
  else {
    a.addEventListener("loadedmetadata", go, { once: true });
    a.addEventListener("error", fallback, { once: true });
    a.load();
  }
}

/** The speaker button alone, for a place where the respelling sits elsewhere
 * (inside a row that is itself a button). Renders nothing where the browser
 * cannot speak. */
export function SpeakButton({
  name,
  say,
  className,
}: {
  name: string;
  say: Say;
  className?: string;
}) {
  const speakable = useSyncExternalStore(noop, canSpeak, () => false);
  const heard = say.heard;
  if (!speakable && !heard) return null;
  const voice = () => {
    if (canSpeak()) speak(say.speak ?? name);
  };
  return (
    <button
      type="button"
      data-tip={
        heard
          ? heard.src.startsWith("/")
            ? "As the Whole Story voice says it"
            : `As the narrator says it (${heard.ref})`
          : undefined
      }
      onClick={(e) => {
        e.stopPropagation();
        if (heard) playClip(heard, voice);
        else voice();
      }}
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
        className,
      )}
    >
      <Volume2 aria-hidden className="size-3.5" />
      <span className="sr-only">Hear {name} said aloud</span>
    </button>
  );
}

export function SayName({
  name,
  say,
  className,
}: {
  name: string;
  say: Say;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-ui text-xs text-ink-muted",
        className,
      )}
    >
      <span>
        <span className="sr-only">Say it </span>
        {say.respell}
      </span>
      <SpeakButton name={name} say={say} className="-my-1.5" />
    </span>
  );
}

const LANG = {
  hebrew: { label: "Hebrew", code: "he", dir: "rtl" },
  aramaic: { label: "Aramaic", code: "arc", dir: "rtl" },
  greek: { label: "Greek", code: "grc", dir: "ltr" },
} as const;

export function OriginalName({
  original: o,
  className,
}: {
  original: Original;
  className?: string;
}) {
  const l = LANG[o.lang];
  return (
    <span className={cn("block font-ui text-xs text-ink-muted", className)}>
      {l.label}{" "}
      <span lang={l.code} dir={l.dir} className="font-reading text-sm text-ink">
        {o.text}
      </span>{" "}
      <i>{o.translit}</i>
      {o.meaning && <>: {o.meaning}</>}
    </span>
  );
}
