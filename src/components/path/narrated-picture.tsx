"use client";
/**
 * A slide's picture while the narrator describes it (slide-art-fullscreen,
 * Rob: "bring the image up full screen while we are describing it, with the
 * caption overlaid, and slide it away again when the narration is done").
 * The picture fills the screen, the narrator's caption (NarrationCaption)
 * over its foot with each word lit; when the part ends it slides down and
 * the deck carries on. Pause holds it up; a tap, the close button or Escape
 * closes it and the narrator skips on to the next part. Reduced motion: a
 * plain fade. The picture is kept while it slides away.
 *
 * It rises only once the picture being told has loaded (a failed one counts:
 * its plate and caption rise), and each picture is its own image element, so
 * the one before it is never seen rising for the next (Rob, 2026-12-22: "when
 * the picture comes up it's the previous picture briefly").
 */
import { useEffect, useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";
import Image from "@/components/myrtle/media-image";
import { NarrationCaption, type Caption } from "./narration-caption";

export function NarratedPicture({
  src,
  caption,
  shown,
  playing,
  moved,
  clock,
  onPlay,
  onPause,
  onClose,
}: {
  /** The picture being told, or the last one while it slides away. */
  src: string | null;
  caption: Caption | null;
  shown: boolean;
  playing: boolean;
  moved?: number;
  clock: () => number;
  onPlay: () => void;
  onPause: () => void;
  /** A tap, the close button or Escape: skip on to the next part. */
  onClose: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  // the picture whose file has arrived (or failed): the overlay waits for it
  const [loaded, setLoaded] = useState<string | null>(null);
  const up = shown && loaded === src;
  // up: focus moves into it so the deck behind is not driven by the keys;
  // down: focus goes back to where it was
  useEffect(() => {
    if (!up) return;
    const from = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    return () => {
      if (from?.isConnected) from.focus({ preventScroll: true });
    };
  }, [up]);
  useEffect(() => {
    if (!up) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [up, onClose]);
  if (!src) return null;
  return (
    <div
      ref={box}
      tabIndex={-1}
      role="dialog"
      aria-modal={up ? "true" : undefined}
      aria-label="The picture being described"
      className="narr-art fixed inset-0 z-50 outline-none"
      data-shown={up ? "" : undefined}
      aria-hidden={!up}
      inert={!up}
      data-narrated-picture
      onClick={onClose}
    >
      <div className="absolute inset-0 cursor-zoom-out">
        <Image
          key={src}
          loading="eager"
          onLoad={() => setLoaded(src)}
          onError={() => setLoaded(src)}
          src={src}
          alt=""
          fill
          sizes="100vw"
          className="object-contain p-4 pb-24 sm:p-8 sm:pb-28"
        />
      </div>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          (playing ? onPause : onPlay)();
        }}
        aria-label={playing ? "Pause the narration" : "Play the narration"}
        className="absolute top-3 left-3 grid size-11 place-items-center rounded-full narr-art-btn focus-visible:outline-2 focus-visible:outline-focus"
      >
        {playing ? (
          <Pause aria-hidden className="size-5" />
        ) : (
          <Play aria-hidden className="size-5" />
        )}
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close the picture"
        className="absolute top-3 right-3 grid size-11 place-items-center rounded-full narr-art-btn focus-visible:outline-2 focus-visible:outline-focus"
      >
        <X aria-hidden className="size-5" />
      </button>
      {/* the caption band rises from this line, the picture's foot */}
      <div
        className="absolute inset-x-0 bottom-0"
        onClick={(e) => e.stopPropagation()}
      >
        <NarrationCaption
          caption={caption}
          shown={up}
          playing={playing}
          moved={moved}
          clock={clock}
        />
      </div>
    </div>
  );
}
