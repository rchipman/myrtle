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
 */
import { useEffect } from "react";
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
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown, onClose]);
  if (!src) return null;
  return (
    <div
      className="narr-art fixed inset-0 z-50 bg-ink text-on-ink"
      data-shown={shown ? "" : undefined}
      aria-hidden={!shown}
      inert={!shown}
      data-narrated-picture
      onClick={onClose}
    >
      <div className="absolute inset-0 cursor-zoom-out">
        <Image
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
        className="absolute top-3 left-3 grid size-11 place-items-center rounded-full bg-on-ink/10 hover:bg-on-ink/20 focus-visible:outline-2 focus-visible:outline-focus"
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
        className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-on-ink/10 hover:bg-on-ink/20 focus-visible:outline-2 focus-visible:outline-focus"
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
          shown={shown}
          playing={playing}
          moved={moved}
          clock={clock}
        />
      </div>
    </div>
  );
}
