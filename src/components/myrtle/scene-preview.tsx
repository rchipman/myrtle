"use client";
/**
 * A generated picture on /generated-art (a painted scene's paintings, a hero
 * scene or a sketch), each one a button that opens it
 * whole (Rob, 2026-12-08: "be cool for a user to be able to click to preview
 * them on that page"). The page crops each painting to its strip along the
 * foot; the preview shows all of it on the page's paper, in a native modal
 * <dialog>. A scene painted three times steps between them with the arrows
 * or the arrow keys. Escape, the close button or a click on the paper
 * closes it.
 */
import Image from "@/components/myrtle/media-image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { MODAL_BACKDROP } from "@/components/progress/modal-chrome";
import { CloseButton } from "@/components/myrtle/close-button";

export function ScenePreview({
  name,
  bands = [],
  images,
  thumb,
  size = [1584, 672],
}: {
  name: string;
  /** The paintings, as public/art/atlas/band-{band}.webp. */
  bands?: string[];
  /** Or the pictures' own paths under public/, shown whole-ish. */
  images?: string[];
  /** The thumbnail's crop, in place of a band's strip along the foot. */
  thumb?: string;
  /** The pictures' natural size, for their layout before they load. */
  size?: [number, number];
}) {
  const box = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  // the whole picture loads only once it is opened (the page has 160 of them)
  const [open, setOpen] = useState(false);
  const srcs = images ?? bands.map((b) => `/art/atlas/band-${b}.webp`);
  const many = srcs.length > 1;
  const src = (i: number) => srcs[i];
  const step = (by: number) =>
    setAt((i) => (i + by + srcs.length) % srcs.length);
  const label = (i: number) =>
    many ? `${name}, painting ${i + 1} of ${srcs.length}` : name;

  return (
    <>
      <div className={many ? "grid grid-cols-3 gap-1" : undefined}>
        {srcs.map((b, i) => (
          <button
            key={b}
            type="button"
            onClick={() => {
              setAt(i);
              setOpen(true);
              box.current?.showModal();
            }}
            aria-label={`See ${label(i)} whole`}
            className="block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <Image
              src={src(i)}
              alt=""
              width={size[0]}
              height={size[1]}
              // a column of the two-up grid in the page's 56rem, or a third of one
              sizes={
                many
                  ? "(min-width: 56rem) 9rem, (min-width: 40rem) 17vw, 34vw"
                  : "(min-width: 56rem) 28rem, (min-width: 40rem) 50vw, 100vw"
              }
              // the painted strip along the foot, not the bare paper above it
              className={cn(
                "w-full object-cover transition-opacity hover:opacity-85",
                !images && "mix-blend-multiply",
                thumb ??
                  cn("object-bottom", many ? "aspect-[3/2]" : "aspect-[3/1]"),
              )}
            />
          </button>
        ))}
      </div>
      <dialog
        ref={box}
        aria-label={label(at)}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (!(e.target as Element).closest("button")) box.current?.close();
        }}
        onKeyDown={(e) => {
          if (!many) return;
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        className={cn(
          "fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none flex-col bg-page p-0 text-ink open:flex",
          MODAL_BACKDROP,
        )}
      >
        <div className="relative flex min-h-0 flex-1 cursor-zoom-out items-center justify-center p-4 sm:p-10">
          {open && (
            <Image
              src={src(at)}
              alt={label(at)}
              width={size[0]}
              height={size[1]}
              sizes="100vw"
              loading="eager"
              className={cn(
                "max-h-full w-auto max-w-full object-contain",
                !images && "mix-blend-multiply",
              )}
            />
          )}
        </div>
        <div className="flex shrink-0 items-center justify-center gap-4 px-6 pb-6 font-ui text-sm text-ink-muted">
          {many && (
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous painting"
              className="grid size-9 place-items-center rounded-full hover:bg-surface-sunken"
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
          )}
          <p className="font-reading text-lg text-ink">
            {name}
            {many && (
              <span className="ml-2 font-ui text-sm text-ink-muted">
                {at + 1} of {srcs.length}
              </span>
            )}
          </p>
          {many && (
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next painting"
              className="grid size-9 place-items-center rounded-full hover:bg-surface-sunken"
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
          )}
        </div>
        <CloseButton
          label="Close"
          onClick={() => box.current?.close()}
          className="absolute top-3 right-3"
        />
      </dialog>
    </>
  );
}
