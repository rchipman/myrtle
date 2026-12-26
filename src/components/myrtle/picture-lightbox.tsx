"use client";
/**
 * Expand a picture to the whole screen for a better look (Rob, 2026-12-07:
 * "offer an expand to lightbox mode so the user can get a better look"). A
 * small round button over the picture's corner opens a native modal
 * <dialog>: the whole picture, uncropped, with its label under it. Escape,
 * the close button or a click anywhere but the credit link closes it.
 *
 * A picture with a nudity swap opens whichever one is showing: the swap when
 * the reader hides artworks with nudity (components/myrtle/art-swap.tsx).
 */
import { useRef } from "react";
import Image from "@/components/myrtle/media-image";
import { Maximize2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { MODAL_BACKDROP } from "@/components/progress/modal-chrome";
import { sourceName } from "@/lib/source-name";
import { useHideNudity } from "@/lib/prefs";
import { shownPicture, type SwapFields } from "@/components/myrtle/art-swap";
import { creditLine } from "@/lib/credit";

export type LightboxPicture = {
  src: string;
  alt: string;
  title?: string;
  credit?: string;
  sourceUrl?: string;
  focus?: readonly [number, number];
  nudity?: true;
  /** Shown instead when the reader hides artworks with nudity. */
  swap?: SwapFields;
};

export function PictureLightbox({
  img: picture,
  className,
  tabIndex,
}: {
  img: LightboxPicture;
  /** Where the button sits; top right of a `relative` parent by default. */
  className?: string;
  tabIndex?: number;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const img = shownPicture(picture, useHideNudity());
  const name = img.title ?? "the picture";
  return (
    <>
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={() => {
          box.current?.showModal();
          // Focus the viewer itself, not its first link: without this, Safari
          // on a phone lands on the credit's link and rings it (Rob,
          // 2026-12-26, lightbox-credit-focus-ring). React's autoFocus is not
          // written to the page, so the dialog's own focusing never sees it.
          box.current?.focus();
        }}
        aria-label={`Expand ${name}`}
        data-tip="Expand"
        className={cn(
          "absolute top-2 right-2 z-10 grid size-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          className,
        )}
      >
        <Maximize2 aria-hidden className="size-4" />
      </button>
      <dialog
        ref={box}
        tabIndex={-1}
        aria-label={name}
        onClick={(e) => {
          // anywhere but the credit's link: the picture fills the box, so
          // the space around it is the picture element too
          if (!(e.target as Element).closest("a")) box.current?.close();
        }}
        className={cn(
          "fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none flex-col bg-black/95 p-0 text-white outline-none open:flex",
          MODAL_BACKDROP,
        )}
      >
        <div className="relative min-h-0 flex-1 cursor-zoom-out">
          <Image
            src={img.src}
            alt={img.alt}
            fill
            sizes="100vw"
            className="object-contain p-4 sm:p-8"
          />
        </div>
        {(img.title || img.credit) && (
          <p className="mx-auto max-w-3xl shrink-0 px-6 pb-6 text-center type-ui-caption text-white/80">
            {img.title && <span className="text-white">{img.title}.</span>}{" "}
            {img.credit && creditLine(img.credit)}
            {img.sourceUrl && (
              <>
                , via{" "}
                <a
                  href={img.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-white/50 underline-offset-2 hover:decoration-white"
                >
                  {sourceName(img.sourceUrl)}
                </a>
                .
              </>
            )}
          </p>
        )}
        <button
          type="button"
          onClick={() => box.current?.close()}
          aria-label="Close"
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
        >
          <X aria-hidden className="size-5" />
        </button>
      </dialog>
    </>
  );
}
